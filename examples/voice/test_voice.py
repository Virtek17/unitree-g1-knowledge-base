"""Offline unit tests. No network, hardware or SDK needed."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch
import wave
import dds_voice
import record_mic
import russian_reply


class VoiceTests(unittest.TestCase):
    def test_wav_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'voice.wav'
            pcm = b'\x00\x01' * 16000
            record_mic.write_wav(p, pcm)
            self.assertEqual(dds_voice.read_pcm(p), pcm)

    def test_wrong_rate_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'bad.wav'
            with wave.open(str(p), 'wb') as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(48000)
                w.writeframes(b'\x00\x00' * 800)
            with self.assertRaises(ValueError):
                dds_voice.read_pcm(p)

    def test_chunking_and_stop(self):
        client = Mock()
        client.PlayStream.return_value = (0, {})
        pcm = b'\x00\x01' * 50000
        with patch.object(dds_voice.time, 'sleep'):
            dds_voice.play(client, pcm)
        self.assertEqual([len(x.args[2]) for x in client.PlayStream.call_args_list], [96000, 4000])
        self.assertEqual(b''.join(x.args[2] for x in client.PlayStream.call_args_list), pcm)
        client.PlayStop.assert_called_once_with(client.PlayStream.call_args_list[0].args[0])

    def test_rpc_failure_stops(self):
        client = Mock()
        client.PlayStream.return_value = (123, {})
        with self.assertRaises(RuntimeError):
            dds_voice.play(client, b'\x00\x00')
        client.PlayStop.assert_called_once()

    def test_allowed_and_unknown_reply(self):
        self.assertEqual(russian_reply.reply('  Привет!  '), 'Привет! Я робот G1.')
        self.assertEqual(russian_reply.reply('Иди вперёд'), russian_reply.reply('неизвестная команда'))


if __name__ == '__main__':
    unittest.main()
