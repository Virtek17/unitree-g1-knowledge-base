# Unitree G1 EDU — база знаний

Русскоязычная энциклопедия по Unitree G1 EDU Professional-F с кистями BrainCo Revo 2 Tactile. Содержит практические главы, документацию и каталог проектов. Материал исследовательский: наличие функции в документации не означает, что она уже проверена на физическом роботе.

**[Открыть энциклопедию онлайн](https://virtek17.github.io/unitree-g1-knowledge-base/)**

## Структура

- [Содержание энциклопедии](docs/knowledge-base.md) — редактируемый Markdown.
- `scripts/build.cjs` — генератор самостоятельной HTML-страницы со встроенными стилями и JavaScript.
- `scripts/check.cjs` — проверки структуры и синтаксиса.
- `.github/workflows/pages.yml` — сборка, проверки и публикация через GitHub Pages.

## Локальный запуск

Node.js 24 LTS; в корне репозитория:

```bash
npm ci
npm run build
npm test
```

Открыть файл `dist/index.html` в браузере.

## Обновление сайта

Изменить `docs/knowledge-base.md` и отправить изменения в `main`. GitHub Actions соберёт и опубликует сайт. Если добавляются или перенумеровываются главы, также обновить массив разделов и навигацию в генераторе. Pull requests запускают проверку, но не публикуют сайт.

Разовая настройка в GitHub: **Settings → Pages → Build and deployment → Source → GitHub Actions**. Для явного запуска открыть **Actions → Build and deploy encyclopedia → Run workflow**.

Не добавляйте реальные пароли, ключи доступа, серийные номера или конфиденциальную телеметрию в репозиторий.
