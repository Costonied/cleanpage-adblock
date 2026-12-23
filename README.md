# CleanPage AdBlock

[![CI](https://github.com/Costonied/cleanpage-adblock/actions/workflows/ci.yml/badge.svg)](https://github.com/Costonied/cleanpage-adblock/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.1.0-brightgreen.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-CleanPage%20AdBlock-4285F4?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/joddhdppmoehkliekeoehkgkmellgeei)

Быстрый и приватный блокировщик рекламы и трекеров для Google Chrome на базе **Manifest V3** (`declarativeNetRequest`).

- **Сайт:** https://cleanpage.isavin.dev/
- **Chrome Web Store:** https://chromewebstore.google.com/detail/joddhdppmoehkliekeoehkgkmellgeei
- **Политика конфиденциальности:** https://cleanpage.isavin.dev/privacy.html
- **Поддержка:** https://cleanpage.isavin.dev/support.html

## Интерфейс

| Popup-панель | Страница настроек |
| --- | --- |
| ![CleanPage AdBlock Popup](store-assets/screenshot-1-popup-1280x800.png) | ![CleanPage AdBlock Settings](store-assets/screenshot-2-options-1280x800.png) |

## Возможности

- **Сетевая блокировка (Manifest V3 DNR):** 4 независимых встроенных набора правил (`1071` статических правил):
  - `ads` - рекламные сети, баннеры, попандеры и видеореклама
  - `trackers` - веб-аналитика, запись сессий и трекинговые пиксели
  - `social` - сторонние виджеты и трекеры соцсетей (опционально)
  - `annoyances` - cookie-баннеры, запросы пуш-уведомлений и оверлеи
- **Косметическая фильтрация:** скрытие рекламных контейнеров и пустых слотов без мигания (`document_start`), мгновенная реакция на паузу и allowlist.
- **Popup-панель:**
  - Глобальный переключатель защиты + индикатор на бейдже
  - Счётчики заблокированных сетевых запросов и скрытых элементов для активной вкладки
  - Белый список для текущего сайта в один клик
  - Быстрые переключатели 4 категорий фильтров
- **Страница настроек (`options.html`):**
  - Управление доверенными сайтами (Allowlist)
  - Свои заблокированные домены (динамические правила DNR)
  - Свои CSS-селекторы для скрытия элементов
  - Экспорт и импорт конфигурации в JSON, сброс к настройкам по умолчанию
- **100% локально:** ноль телеметрии, ноль внешних запросов, ноль удалённого кода.
- **Локализация и темы:** поддержка русского и английского языков (`_locales/ru`, `_locales/en`), автоматическая светлая и тёмная тема.

## Структура проекта

- `extension/` - исходный код Chrome-расширения (готов к загрузке через `Load unpacked`)
- `data/filter-sources/` - исходные списки доменов, исключений (`protected-domains.txt`) и косметических селекторов
- `scripts/build-rules.mjs` - детерминированный генератор статических правил DNR и синхронизатор косметических фильтров
- `scripts/validate-extension.mjs` - валидатор манифеста, правил DNR, локализаций и политик CWS
- `scripts/build-zip.mjs` - сборка чистого архива в `dist/` для Chrome Web Store
- `scripts/generate-assets.mjs` - генерация иконок и графики для Chrome Web Store
- `tests/` - юнит- и интеграционные тесты (`node --test`)
- `store-assets/` - готовые иконки, промо-плитки, скриншоты (`1280x800`), тексты карточки и ответы для Privacy Practices
- `docs/` - готовый статический сайт для GitHub Pages на `cleanpage.isavin.dev` (главная, Privacy Policy, Support, Terms of Use, 404)
- `CHROME_WEB_STORE.md` - пошаговое руководство публикации в Chrome Web Store
- `PRIVACY_POLICY.md` и `docs/privacy.html` - политика конфиденциальности (плюс редирект со старого пути `docs/privacy-policy.html`)

## Команды

Требуется Node.js 20+ (внешних npm-зависимостей нет).

```bash
# Пересборка статических правил DNR и косметических селекторов из data/filter-sources/
npm run build:rules

# Валидация манифеста, DNR-правил и запуск всех тестов
npm run check

# Сборка релизного ZIP-пакета для Chrome Web Store
npm run build

# Перегенерация HTML сайта перед коммитом
npm run build:website

# Перегенерация иконок и CWS-ассетов (требуется rsvg-convert)
node scripts/generate-assets.mjs
```

## Локальная установка в Chrome

1. Откройте `chrome://extensions/`
2. Включите **Режим разработчика** (Developer mode)
3. Нажмите **Загрузить распакованное расширение** (Load unpacked) и выберите папку `extension/`

## Публикация в Chrome Web Store

Подробная инструкция и чеклист - в файле [CHROME_WEB_STORE.md](CHROME_WEB_STORE.md).
