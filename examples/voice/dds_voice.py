#!/usr/bin/env python3
"""Audio-only Unitree G1 SDK2 probe. No locomotion, arm or low-level APIs."""
import argparse
import time
import uuid
import wave
from pathlib import Path

RATE = 16000
BYTES_PER_SECOND = RATE * 2
MAX_SECONDS = 30


def read_pcm(path):
    with wave.open(str(path), 'rb') as wav:
        if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate(), wav.getcomptype()) != (1, 2, RATE, 'NONE'):
            raise ValueError('WAV must be uncompressed 16000 Hz mono signed PCM16 LE')
        if not 0 < wav.getnframes() <= RATE * MAX_SECONDS:
            raise ValueError(f'Use a nonempty clip of at most {MAX_SECONDS} s for this test')
        pcm = wav.readframes(wav.getnframes())
        if len(pcm) != wav.getnframes() * 2:
            raise ValueError('Incomplete WAV data')
        return pcm


def ensure_ok(result, method):
    code = result[0] if isinstance(result, tuple) else result
    if code != 0:
        raise RuntimeError(f'{method}: return code {code!r}')
    return result


def play(client, pcm):
    # The upstream WAV demo sends 96,000-byte blocks. Keep the final block
    # playing instead of calling PlayStop as soon as its RPC is acknowledged.
    app = 'g1_kb_' + uuid.uuid4().hex[:12]
    stream = uuid.uuid4().hex
    started = time.monotonic()
    try:
        for offset in range(0, len(pcm), 96000):
            if offset:
                time.sleep(1.0)
            ensure_ok(client.PlayStream(app, stream, pcm[offset:offset+96000]), 'PlayStream')
        time.sleep(max(0.5, len(pcm) / BYTES_PER_SECOND + 1.0 - (time.monotonic() - started)))
    except (Exception, KeyboardInterrupt):
        client.PlayStop(app)
        raise
    client.PlayStop(app)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--interface', required=True, help='Actual DDS Ethernet interface, e.g. eth0')
    sub = p.add_subparsers(dest='command', required=True)
    v = sub.add_parser('volume'); v.add_argument('--set', type=int, choices=range(0, 51), metavar='0..50')
    t = sub.add_parser('tts'); t.add_argument('text'); t.add_argument('--speaker', type=int, choices=(0, 1), default=1)
    w = sub.add_parser('play'); w.add_argument('file', type=Path)
    a = sub.add_parser('listen-asr'); a.add_argument('--seconds', type=int, default=20, choices=range(1, 121), metavar='1..120')
    args = p.parse_args()
    pcm = read_pcm(args.file) if args.command == 'play' else None
    if args.command == 'tts' and not (1 <= len(args.text.strip()) <= 200):
        p.error('Use a short test sentence (1–200 characters)')
    from unitree_sdk2py.core.channel import ChannelFactoryInitialize, ChannelSubscriber
    from unitree_sdk2py.g1.audio.g1_audio_client import AudioClient
    ChannelFactoryInitialize(0, args.interface)
    if args.command == 'listen-asr':
        from unitree_sdk2py.idl.std_msgs.msg.dds_ import String_
        subscriber = ChannelSubscriber('rt/audio_msg', String_)
        subscriber.Init(lambda msg: print(msg.data, flush=True), 10)
        try:
            print('Listening for ASR events (not raw microphone audio). Ctrl+C to exit.')
            time.sleep(args.seconds)
        finally:
            subscriber.Close()
        return
    client = AudioClient()
    client.SetTimeout(10.0)
    client.Init()
    code, info = ensure_ok(client.GetVolume(), 'GetVolume')
    print('Volume:', info)
    if args.command == 'volume':
        if args.set is not None:
            ensure_ok(client.SetVolume(args.set), 'SetVolume')
            print('New volume:', ensure_ok(client.GetVolume(), 'GetVolume')[1])
        return
    # Do not silently change persistent volume before speech.
    volume = info.get('volume') if isinstance(info, dict) else None
    if not isinstance(volume, int) or not 1 <= volume <= 50:
        raise RuntimeError('Set a quiet, nonzero volume first with the app or volume --set 25')
    if args.command == 'tts':
        ensure_ok(client.TtsMaker(args.text, args.speaker), 'TtsMaker')
        print('TTS request accepted. Verify actual sound at the robot.')
    elif args.command == 'play':
        play(client, pcm)
        print('Audio sent. Verify that speech finished at the robot.')


if __name__ == '__main__':
    main()
