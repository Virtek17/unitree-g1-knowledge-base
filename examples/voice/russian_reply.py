#!/usr/bin/env python3
"""Offline Russian ASR and rule-based replies. Never connects to robot motors."""
import argparse
import re
from pathlib import Path


def reply(text):
    normalized = ' '.join(re.findall(r'[а-яёa-z0-9]+', text.lower())).replace('ё', 'е')
    answers = {
        'привет': 'Привет! Я робот G1.',
        'поздоровайся': 'Здравствуйте! Приятно познакомиться.',
        'как тебя зовут': 'Меня зовут Джи один.',
        'что ты умеешь': 'Сейчас я учусь понимать русский язык и отвечать голосом.',
        'статус': 'Голосовой модуль отвечает. Состояние робота не проверено.',
    }
    return answers.get(normalized, 'Я не распознал разрешенную команду. Повторите, пожалуйста.')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('wav', type=Path)
    p.add_argument('--model', default='small', help='Multilingual Whisper model name or existing local CTranslate2 path')
    p.add_argument('--out', type=Path, default=Path('reply.txt'))
    args = p.parse_args()
    from faster_whisper import WhisperModel
    model = WhisperModel(args.model, device='cpu', compute_type='int8')
    segments, _ = model.transcribe(str(args.wav), language='ru', vad_filter=True, condition_on_previous_text=False)
    transcript = ' '.join(s.text.strip() for s in segments).strip()
    answer = reply(transcript)
    print('Распознано:', transcript)
    print('Ответ:', answer)
    args.out.write_text(answer, encoding='utf-8')


if __name__ == '__main__':
    main()
