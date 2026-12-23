# План 02: Публикация в Microsoft Edge Add-ons и Firefox Add-ons (AMO)

**Статус:** Не начат  
**Приоритет:** Высокий  
**Оценка:** 2–4 часа (Edge ~30 мин, Firefox ~2–3 ч)  
**Зависимости:** Желательно после одобрения `v1.0.0` в Chrome Web Store (чтобы убедиться, что нет замечаний к манифесту/политике)

---

## Часть A: Microsoft Edge Add-ons (быстрая победа, бесплатно)

Microsoft Edge основан на Chromium и полностью поддерживает Manifest V3 (`declarativeNetRequest`, `declarativeNetRequestFeedback`, `storage.sync`, `tabs`).

### Шаги
- [ ] Зарегистрировать аккаунт разработчика в [Microsoft Partner Center — Edge Program](https://partner.microsoft.com/en-us/dashboard/microsoftedge/) (регистрация **бесплатная**).
- [ ] Проверить `extension/` локально в Microsoft Edge (`edge://extensions/` → Developer mode → Load unpacked):
  - Проверить счётчик на бейдже (`setExtensionActionOptions({ displayActionCountAsBadgeText: true })`)
  - Проверить popup, паузу на сайте, настройки, экспорт/импорт JSON
- [ ] Загрузить существующий архив `dist/cleanpage-adblock-v1.0.0.zip` в Partner Center.
- [ ] Заполнить карточку магазина из готовых файлов:
  - Тексты: `store-assets/listing-en.md` и `store-assets/listing-ru.md`
  - Иконка и скриншоты: `store-assets/icons/store-icon-128.png`, `store-assets/screenshot-*-1280x800.png`, `store-assets/promo-small-440x280.png`
  - URLs: `https://cleanpage.isavin.dev/`, `https://cleanpage.isavin.dev/privacy.html`, `https://cleanpage.isavin.dev/support.html`
  - Notes for certification: кратко описать тестирование на сайте с рекламой и приложить обоснования из `store-assets/cws-privacy-answers.md`
- [ ] После публикации добавить ссылку **Add to Edge** в `README.md` и (опционально) на `cleanpage.isavin.dev`.

---

## Часть B: Firefox Add-ons (AMO, бесплатно)

Firefox поддерживает Manifest V3 и `declarativeNetRequest`, но имеет несколько важных отличий от Chrome.

### Технические отличия, которые нужно учесть
1. **Манифест (`manifest.json`):**
   - Обязателен `browser_specific_settings.gecko`:
     ```json
     "browser_specific_settings": {
       "gecko": {
         "id": "cleanpage-adblock@isavin.dev",
         "strict_min_version": "115.0"
       }
     }
     ```
   - `background`: Firefox поддерживает `background.scripts` (Event Page) стабильнее, чем `service_worker` (или указать оба поля с fallback в зависимости от целевой версии Firefox).
   - Убрать Chrome-специфичное поле `minimum_chrome_version`.
   - Проверить `data_collection_permissions` (если требуется актуальными правилами AMO для новых расширений — указать `required: ["none"]`).
2. **Отличия API `declarativeNetRequest` в Firefox:**
   - В `extension/src/background/service-worker.js` проверить поддержку `chrome.declarativeNetRequest.getMatchedRules({ tabId })` и `setExtensionActionOptions({ displayActionCountAsBadgeText: true })` в Firefox — добавить безопасный fallback, если метод отсутствует или работает иначе.
   - Убедиться, что `host_permissions` в MV3 Firefox запрашиваются/объясняются корректно (в Firefox MV3 пользователь может отдельно выдавать host permissions — предусмотреть понятное уведомление в popup, если доступа к текущему сайту нет).

### Шаги реализации
- [ ] Сделать универсальный скрипт сборки `scripts/build-zip.mjs` с флагом цели (или отдельный `npm run build:firefox`):
  - `npm run build` → `dist/cleanpage-adblock-chrome-vX.Y.Z.zip` (и/или прежнее имя для CWS/Edge)
  - `npm run build:firefox` → собирает временный каталог, трансформирует `manifest.json` под Gecko, упаковывает `dist/cleanpage-adblock-firefox-vX.Y.Z.zip`
- [ ] Добавить валидацию Firefox-манифеста в `scripts/validate-extension.mjs` и тесты в `tests/`
- [ ] Протестировать в Firefox (`about:debugging#/runtime/this-firefox` → Load Temporary Add-on) и через `web-ext lint`
- [ ] Создать аккаунт на [addons.mozilla.org (AMO)](https://addons.mozilla.org/developers/), загрузить XPI/ZIP и исходный код (у нас нет минификации/бандлеров, поэтому ревью AMO проходит быстро)
- [ ] Создать файл `EDGE_AND_FIREFOX.md` (или дополнить документацию релизов) с инструкцией обновления всех трёх магазинов

---

## Критерии готовности (Acceptance Criteria)

- [ ] Расширение опубликовано в Microsoft Edge Add-ons
- [ ] Команда `npm run build:firefox` собирает валидный пакет без ошибок `web-ext lint`
- [ ] Расширение проверено вручную в Edge и Firefox и отправлено на ревью в AMO
