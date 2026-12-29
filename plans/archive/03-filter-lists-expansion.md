# План 03: Расширение баз фильтров и косметической блокировки (`v1.1.0`)

**Статус:** Выполнен (релиз `v1.1.0`)  
**Приоритет:** Средний  
**Оценка:** 3–5 часов  
**Зависимости:** Нет (готовится к релизу `v1.1.0`)

---

## Итоговое состояние (`v1.1.0`)

База расширена со 158 до **1 084 статических правил** DNR (сгенерировано детерминированно из `data/filter-sources/`):
- `rules/ads.json` — 535 правил (ID `10001+`)
- `rules/trackers.json` — 300 правил (ID `20001+`)
- `rules/social.json` — 88 правил (ID `30001+`, строго `domainType: "thirdParty"`)
- `rules/annoyances.json` — 161 правило (ID `40001+`)

Дополнительно в `v1.1.0` добавлены:
- Схлопывание пустых рекламных контейнеров и скелетонов в `content.js` с самовосстановлением на SPA-сайтах
- Site-specific косметические и процедурные правила (Habr, YouTube, Reddit, Mail.ru, Дзен), включая защиту от анти-адблок обфускации на Mail.ru
- Поле `"homepage_url": "https://cleanpage.isavin.dev/"` в `extension/manifest.json` (из плана #1)

Лимит Chrome Manifest V3 для статических правил — **30 000+ гарантированных правил** на расширение, поэтому запас огромный, при этом можно сохранить 100% локальность и минимальный размер ZIP.

---

## Задачи

### 1. Инфраструктура генерации и проверки правил
- [x] Создать удобный источник списков доменов (например, `data/filter-sources/` в текстовом формате по домену на строку с комментариями) + скрипт `scripts/build-rules.mjs`, который:
  - Нормализует домены, удаляет дубликаты (внутри списка и между категориями)
  - Присваивает стабильные непересекающиеся диапазоны ID:
    - `ads`: `10001–19999` (или оставить `1001–9999`)
    - `trackers`: `20001–29999`
    - `social`: `30001–39999`
    - `annoyances`: `40001–49999`
  - Генерирует компактные JSON-файлы в `extension/rules/`
  - Проверяет, что ни один критичный системный/CDN-домен (Google Fonts, Cloudflare CDN, GitHub, банки, OAuth-провайдеры) случайно не попал в блок-лист (список исключений `protected-domains.txt`)
- [x] Расширить `scripts/validate-extension.mjs`:
  - Проверка отсутствия дублей `urlFilter` между всеми 4 rulesets
  - Проверка лимитов Chrome DNR (`MAX_NUMBER_OF_STATIC_RULES`)
  - Проверка, что правила не блокируют `main_frame` (чтобы не ломать переходы на сайты целиком)

### 2. Расширение сетевых правил (`extension/rules/*.json`)
Целевой объём для `v1.1.0`: **500–1500 тщательно отобранных правил** без ложных срабатываний.
- [x] **`ads.json`:**
  - Дополнить крупными международными ad-exchange / SSP / header-bidding сетями (Prebid, Magnite, Index Exchange, Sovrn, SmartAdServer, Teads, Yieldmo, GumGum, TripleLift, SpotX, FreeWheel и др.)
  - Дополнить рекламными сетями рунета и СНГ (РСЯ / `an.yandex.ru` зеркала, `adriver.ru`, `begun.ru`, `mgid.com`, `marketgid.com`, `lentainform.com`, `smi2.ru`, `directadvert.ru`, `relap.io`, `mytarget` / `vk` ad-домены)
  - Добавить отдельные правила только для `thirdParty` (`domainType: "thirdParty"`), где это снижает риск поломок first-party функционала
- [x] **`trackers.json`:**
  - Дополнить популярными системами аналитики, A/B-тестов, session replay и тепловых карт (Hotjar, FullStory, Clarity, LogRocket, Mixpanel, Amplitude, Segment, Heap, Optimizely, VWO, Yandex Metrika / `mc.yandex.ru`, Top.Mail.Ru, LiveInternet, Rambler Top100, Sentry-подобные не трогать или проверять аккуратно)
- [x] **`social.json`:**
  - Дополнить сторонними виджетами и трекерами (Facebook/Meta Pixel, X/Twitter syndication, LinkedIn Insight, TikTok Pixel, Pinterest Tag, VK Pixel/Widgets, OK Widgets, Telegram Widget — строго с `domainType: "thirdParty"`, чтобы сами соцсети работали нормально)
- [x] **`annoyances.json`:**
  - Дополнить популярными CMP (Cookie Management Platforms): OneTrust, Cookiebot, Quantcast, Didomi, Sourcepoint, TrustArc, Osano, CookieYes, Usercentrics, Complianz, Termly
  - Добавить сервисы назойливых push-уведомлений и маркетинговых попапов (OneSignal, Pushwoosh, Gravitec, SendPulse push, Intercom/Drift-подобные только если не ломают саппорт — проверять отдельно)

### 3. Усиление косметической фильтрации (`extension/src/content/cosmetic.css` и `content.js`)
- [x] Вынести общие списки селекторов из `cosmetic.css` и `content.js` в единый источник (сейчас селекторы дублируются в обоих файлах, что легко рассинхронизировать)
- [x] Добавить косметические правила для популярных cookie-оверлеев и блокировок скролла (`overflow: hidden` на `body` после скрытия cookie-баннера — осторожно, только при наличии конкретного CMP-класса)
- [x] Проверить, чтобы широкие селекторы (например, `[class*="ad-"]`) **не** использовались — только точные классы/ID/атрибуты во избежание ложных срабатываний

### 4. Синхронизация сайта, документации и тестирование
- [x] Обновить числа статических правил в `scripts/build-website.mjs` (лучше читать их динамически прямо из `extension/rules/*.json`, чтобы не править руками при каждом релизе!)
- [x] Пересобрать сайт (`npm run build:website`)
- [x] Добавить юнит-тесты в `tests/` на генератор правил и отсутствие конфликтов с `protected-domains.txt`
- [x] Протестировать вручную на популярных сайтах (включая Habr, YouTube, Reddit, Mail.ru, Дзен) и покрыть регрессионными тестами в `tests/cosmetic-collapse.test.mjs`

---

## Критерии готовности (Acceptance Criteria)

- [x] Правила генерируются детерминированно из текстовых списков с проверкой на дубли и защищённые домены
- [x] `scripts/build-website.mjs` автоматически подставляет актуальное количество правил из `extension/rules/*.json`
- [x] Нет ложных срабатываний на проверенных сайтах и регрессионных сценариях (`tests/cosmetic-collapse.test.mjs`)
- [x] `npm run check && npm run build` проходит без ошибок
