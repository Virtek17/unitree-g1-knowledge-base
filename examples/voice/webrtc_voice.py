#!/usr/bin/env python3
"""Third-party G1 WebRTC SDK: read voice settings or explicitly play audio."""
import argparse
import getpass
import os
import re
import time
from pathlib import Path


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--ip', required=True, help='Verified robot PC1 address')
    sub = p.add_subparsers(dest='command', required=True)
    v = sub.add_parser('volume'); v.add_argument('--set', type=int, choices=range(0,51), metavar='0..50')
    sub.add_parser('status')
    t = sub.add_parser('tts'); t.add_argument('text'); t.add_argument('--speaker', type=int, choices=(0,1), default=1)
    f = sub.add_parser('play'); f.add_argument('file', type=Path)
    args = p.parse_args()
    if args.command == 'play' and not args.file.is_file():
        p.error('No local audio file')
    if args.command == 'tts' and not (1 <= len(args.text.strip()) <= 200):
        p.error('Use a short test sentence')
    # Avoid putting the real AES key in the command line, repository or logs.
    key = os.environ.get('G1_AES_KEY') or getpass.getpass('G1 AES key (32 hex characters): ')
    if not re.fullmatch(r'[0-9a-fA-F]{32}', key):
        p.error('Expected 32 hexadecimal characters from authorized pairing')
    from unitree_webrtc_sdk import RobotConnection, ChannelFactoryInitialize
    from unitree_webrtc_sdk.g1.audio.g1_audio_client import AudioClient
    conn = RobotConnection(ip=args.ip, aes_key=key, robot='G1').connect()
    try:
        ChannelFactoryInitialize(conn)
        audio = AudioClient()
        audio.SetTimeout(10.0)
        audio.Init()
        code, state = audio.GetVolume()
        if code != 0:
            raise RuntimeError(f'GetVolume: {code}')
        print('Volume:', state)
        if args.command == 'status':
            for method in ('GetVuiMode', 'GetWakeupName', 'GetAsrEnable', 'GetOfflineVoiceEnable'):
                try:
                    print(method, getattr(audio, method)())
                except Exception as exc:
                    print(method, type(exc).__name__)
            return
        if args.command == 'volume':
            if args.set is not None:
                code = audio.SetVolume(args.set)
                if code != 0:
                    raise RuntimeError(f'SetVolume: {code}')
                print('New volume:', audio.GetVolume())
            return
        level = state.get('volume') if isinstance(state, dict) else None
        if not isinstance(level, int) or not 1 <= level <= 50:
            raise RuntimeError('Set a quiet, nonzero volume first (volume --set 25)')
        if args.command == 'tts':
            code = audio.TtsMaker(args.text, args.speaker)
            if code != 0:
                raise RuntimeError(f'TtsMaker: {code}')
            print('TTS queued; listen at the robot. Waiting briefly before closing.')
            time.sleep(10)
        else:
            from unitree_webrtc_sdk.g1.audiohub.audio_player import AudioPlayer
            player = AudioPlayer(connection=conn, keep=False)
            try:
                code = player.Play(str(args.file))
                if code != 0:
                    raise RuntimeError(f'AudioPlayer.Play: {code}')
                print('Playback reported complete')
            finally:
                player.Close()
    finally:
        conn.close()


if __name__ == '__main__':
    main()
