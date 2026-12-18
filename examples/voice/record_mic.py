#!/usr/bin/env python3
"""Receive the G1 microphone's documented PCM multicast, save a bounded WAV."""
import argparse
import ipaddress
import socket
import time
import wave
from pathlib import Path

GROUP = '239.168.123.161'
PORT = 5555
RATE = 16000


def capture(local_ip, seconds, source_ip=None):
    target = seconds * RATE * 2
    data = bytearray()
    deadline = time.monotonic() + seconds + 10
    membership = socket.inet_aton(GROUP) + socket.inet_aton(local_ip)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP) as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(('', PORT))
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, membership)
        try:
            while len(data) < target:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError(f'Only {len(data)}/{target} PCM bytes. Check multicast and voice service.')
                sock.settimeout(min(remaining, 1.0))
                try:
                    packet, source = sock.recvfrom(65535)
                except socket.timeout:
                    continue
                if source_ip and source[0] != source_ip:
                    continue
                if not packet or len(packet) % 2:
                    continue
                data.extend(packet[:target-len(data)])
        finally:
            sock.setsockopt(socket.IPPROTO_IP, socket.IP_DROP_MEMBERSHIP, membership)
    return bytes(data)


def write_wav(path, data):
    with wave.open(str(path), 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(data)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--local-ip', required=True, type=lambda s: str(ipaddress.IPv4Address(s)))
    p.add_argument('--source-ip', type=lambda s: str(ipaddress.IPv4Address(s)), help='Optional sender filter: verified G1 PC1 IP')
    p.add_argument('--seconds', type=int, default=5, choices=range(1, 31), metavar='1..30')
    p.add_argument('--out', type=Path, default=Path('mic.wav'))
    args = p.parse_args()
    if args.out.exists():
        p.error('Output already exists; choose a different filename')
    print('Speak after the script starts. Record only with consent.', flush=True)
    pcm = capture(args.local_ip, args.seconds, args.source_ip)
    write_wav(args.out, pcm)
    print(f'Saved {args.out}: {len(pcm)} bytes of PCM, {args.seconds} s')


if __name__ == '__main__':
    main()
