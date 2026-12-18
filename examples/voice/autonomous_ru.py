#!/usr/bin/env python3
"""Independent, audio-only PC2 prototype. No ROS or actuator API, no cloud."""
import argparse
import ipaddress
import json
import math
from pathlib import Path
import re
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
import wave

from record_mic import GROUP, PORT, RATE

BPS = RATE * 2
SYSTEM_PROMPT = (
    "Ты голосовой ассистент робота Джи один. Отвечай только по-русски, "
    "одним или двумя короткими предложениями. Ты можешь только говорить. "
    "Не утверждай, что выполнил действие или знаешь состояние робота."
)


def query_from_transcript(text):
    """Only speak when the recognized utterance starts with an address."""
    m = re.match(r'^\s*робот[\s,.:!?—-]+(.+)$', text, re.I | re.S)
    return m.group(1).strip()[:500] if m else ''


def is_loud(pcm, threshold):
    values = struct.iter_unpack('<h', pcm)
    n = len(pcm) // 2
    return n > 0 and math.sqrt(sum(x[0] ** 2 for x in values) / n) / 32768 >= threshold


class Gate:
    """Bounded PCM endpointing with pre-roll; timestamps are packet-arrival estimates."""
    def __init__(self, threshold=0.012, silence=0.65, max_seconds=8):
        self.threshold = threshold
        self.silence_bytes = int(silence * BPS)
        self.max_bytes = int(max_seconds * BPS)
        self.pre = bytearray()
        self.audio = bytearray()
        self.quiet = 0
        self.last_loud = None

    def feed(self, pcm, now):
        if not pcm or len(pcm) % 2:
            return False
        loud = is_loud(pcm, self.threshold)
        if self.last_loud is None and not loud:
            self.pre.extend(pcm)
            self.pre = self.pre[-int(0.3 * BPS):]
            return False
        if self.last_loud is None:
            self.audio.extend(self.pre)
        self.audio.extend(pcm[:max(0, self.max_bytes - len(self.audio))])
        if loud:
            self.last_loud = now
            self.quiet = 0
        else:
            self.quiet += len(pcm)
        return self.quiet >= self.silence_bytes or len(self.audio) >= self.max_bytes


def listen(local_ip, source_ip, threshold, silence):
    gate = Gate(threshold, silence)
    start = time.monotonic()
    membership = socket.inet_aton(GROUP) + socket.inet_aton(local_ip)
    got_packets = False
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP) as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(('', PORT))
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, membership)
        sock.settimeout(0.25)
        while time.monotonic() - start < 14:
            if gate.last_loud is None and time.monotonic() - start >= 5:
                break
            try:
                packet, addr = sock.recvfrom(65535)
            except socket.timeout:
                continue
            if addr[0] != source_ip:
                continue
            got_packets = True
            if gate.feed(packet, time.monotonic()):
                break
    if not got_packets:
        raise TimeoutError('No microphone packets from verified source IP')
    if gate.last_loud is None:
        return None, None
    return bytes(gate.audio), gate.last_loud


def chat_payload(model, prompt):
    # No tools or arbitrary function execution; keep requests local and short.
    return {
        'model': model, 'stream': False, 'think': False, 'keep_alive': '5m',
        'messages': [{'role': 'system', 'content': SYSTEM_PROMPT},
                     {'role': 'user', 'content': prompt[:500]}],
        'options': {'num_ctx': 2048, 'num_predict': 64, 'temperature': 0.3},
    }


def ask(model, prompt):
    req = urllib.request.Request(
        'http://127.0.0.1:11434/api/chat', method='POST',
        data=json.dumps(chat_payload(model, prompt)).encode('utf-8'),
        headers={'Content-Type': 'application/json'})
    # Avoid environment-configured HTTP proxies for local requests.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(req, timeout=60) as response:
        data = json.loads(response.read(256 * 1024))
    reply = data['message']['content'].strip()[:300]
    if not reply:
        raise ValueError('Ollama returned no spoken answer (verify think=false)')
    return reply, {key: data.get(key) for key in ('load_duration', 'eval_count', 'eval_duration')}


def synthesize(voice, text, temp, ffmpeg):
    raw = temp / 'raw.wav'
    converted = temp / 'g1.wav'
    with wave.open(str(raw), 'wb') as wav:
        voice.synthesize_wav(text, wav)
    subprocess.run([ffmpeg, '-nostdin', '-loglevel', 'error', '-y', '-i', str(raw),
                    '-ac', '1', '-ar', str(RATE), '-c:a', 'pcm_s16le', str(converted)],
                   check=True, timeout=30)
    return converted


def play(dds_python, interface, path):
    script = Path(__file__).with_name('dds_voice.py')
    subprocess.run([dds_python, str(script), '--interface', interface, 'play', str(path)],
                   check=True, timeout=60)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument('--text', help='Test one text question without microphone')
    mode.add_argument('--once', action='store_true', help='Listen to one utterance')
    mode.add_argument('--loop', action='store_true', help='Explicitly enable continuous listening')
    p.add_argument('--asr-model', type=Path, required=True, help='Local model snapshot path')
    p.add_argument('--voice', type=Path, required=True, help='Local Piper ONNX (1.5+)')
    p.add_argument('--model', choices=('qwen3:4b', 'qwen3:1.7b'), default='qwen3:4b')
    p.add_argument('--interface', required=True)
    p.add_argument('--local-ip', type=ipaddress.IPv4Address)
    p.add_argument('--source-ip', type=ipaddress.IPv4Address)
    p.add_argument('--dds-python', required=True, help='Absolute path to verified SDK Python')
    p.add_argument('--ffmpeg', default='/usr/bin/ffmpeg')
    p.add_argument('--threshold', type=float, default=0.012)
    p.add_argument('--silence', type=float, default=0.65)
    a = p.parse_args()
    if a.text is not None and not a.text.strip():
        p.error('Provide nonempty test text')
    if not a.text and (a.local_ip is None or a.source_ip is None):
        p.error('On-robot listening requires verified --local-ip and --source-ip')
    if not 0.001 <= a.threshold <= 0.2 or not 0.3 <= a.silence <= 2:
        p.error('Threshold range 0.001–0.2; silence range 0.3–2 seconds')
    if not a.asr_model.is_dir() or not a.voice.is_file() or not Path(str(a.voice)+'.json').is_file():
        p.error('Install ASR snapshot and Piper ONNX+JSON locally first')
    from piper import PiperVoice
    voice = PiperVoice.load(str(a.voice))
    if not a.text:
        from faster_whisper import WhisperModel
        import numpy as np
        model = WhisperModel(str(a.asr_model), device='cpu', compute_type='int8',
                             local_files_only=True, cpu_threads=2)
    print('Voice assistant ready; only says text. No robot motion API.', flush=True)
    while True:
        t_end = None
        if a.text:
            question = a.text
            t0 = time.monotonic()
            t_asr = t0
        else:
            pcm, t_end = listen(str(a.local_ip), str(a.source_ip), a.threshold, a.silence)
            if pcm is None:
                if a.loop:
                    continue
                break
            t0 = time.monotonic()
            samples = np.frombuffer(pcm, dtype='<i2').astype(np.float32) / 32768
            segments, _ = model.transcribe(samples, language='ru', beam_size=1,
                                           vad_filter=True, condition_on_previous_text=False)
            question = query_from_transcript(' '.join(seg.text.strip() for seg in segments))
            t_asr = time.monotonic()
            if not question:
                print('No recognized address; no response.', flush=True)
                if a.loop:
                    continue
                break
        reply, metrics = ask(a.model, question)
        t_llm = time.monotonic()
        with tempfile.TemporaryDirectory(prefix='g1voice-') as d:
            output = synthesize(voice, reply, Path(d), a.ffmpeg)
            t_tts = time.monotonic()
            # Before DDS request, NOT actual first audible sample.
            print(json.dumps({'asr_s': round(t_asr-t0, 3),
                              'llm_s': round(t_llm-t_asr, 3),
                              'tts_convert_s': round(t_tts-t_llm, 3),
                              'last_loud_to_sdk_launch_s': None if t_end is None else round(t_tts-t_end, 3),
                              **metrics}), flush=True)
            play(a.dds_python, a.interface, output)
        print('Playback command finished; listening resumes after cooldown.', flush=True)
        if not a.loop:
            break
        time.sleep(0.7)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
    except Exception as exc:
        # Do not log prompts or raw microphones.
        print('Voice assistant stopped:', type(exc).__name__, file=sys.stderr)
        sys.exit(1)
