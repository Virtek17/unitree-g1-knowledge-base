import struct
import unittest
from autonomous_ru import Gate, BPS, query_from_transcript, chat_payload


class AutonomousTests(unittest.TestCase):
    def test_activation(self):
        self.assertEqual(query_from_transcript('Робот, как дела?'), 'как дела?')
        self.assertEqual(query_from_transcript('Это робот, как дела?'), '')
        self.assertEqual(query_from_transcript('робот'), '')

    def test_bounded_gate(self):
        gate = Gate(silence=0.5)
        silence = b'\x00\x00' * 1600
        loud = struct.pack('<h', 2000) * 1600
        for _ in range(10):
            self.assertFalse(gate.feed(silence, 0))
        self.assertLessEqual(len(gate.pre), int(.3 * BPS))
        self.assertFalse(gate.feed(loud, 1))
        for _ in range(4):
            self.assertFalse(gate.feed(silence, 2))
        self.assertTrue(gate.feed(silence, 2))
        self.assertEqual(gate.last_loud, 1)

    def test_max_capture(self):
        gate = Gate(max_seconds=1)
        loud = struct.pack('<h', 2000) * 1600
        for _ in range(9):
            self.assertFalse(gate.feed(loud, 1))
        self.assertTrue(gate.feed(loud, 2))
        self.assertEqual(len(gate.audio), BPS)

    def test_request_has_no_tools_and_no_thinking(self):
        body = chat_payload('qwen3:4b', 'Статус')
        self.assertFalse(body['think'])
        self.assertFalse(body['stream'])
        self.assertNotIn('tools', body)
        self.assertEqual(body['options']['num_predict'], 64)


if __name__ == '__main__':
    unittest.main()
