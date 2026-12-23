# Публикация CleanPage AdBlock в Chrome Web Store

Полный пошаговый чеклист от локальной проверки до публикации в магазине расширений Chrome.

---

## Шаг 1. Локальная проверка расширения в Chrome (2 минуты)

1. Откройте в Chrome: `chrome://extensions/`
2. Включите **Режим разработчика** (Developer mode) в правом верхнем углу.
3. Нажмите **Загрузить распакованное расширение** (Load unpacked).
4. Выберите папку `extension/` из этого репозитория (`/Users/igor/jetbrains/idea/cleanpage-adblock/extension`).
5. Проверьте работу на любом сайте с рекламой:
   - На иконке расширения появится счётчик заблокированных запросов.
   - Кликните по иконке: откроется popup со статистикой, переключателями категорий и кнопкой «Пауза на этом сайте».
   - Нажмите «Настройки и свои фильтры»: проверьте белый список, свои домены, CSS-селекторы и экспорт/импорт JSON.

---

## Шаг 2. Сборка чистого ZIP-архива для загрузки

Архив уже собран командой:
```bash
npm run check && npm run build
```
Готовый файл для загрузки в Chrome Web Store:
```
dist/cleanpage-adblock-v1.0.0.zip
```
(Не загружайте весь репозиторий - в Chrome Web Store загружается только этот ZIP, где `manifest.json` находится в корне архива.)

---

## Шаг 3. Регистрация аккаунта разработчика Chrome Web Store

1. Перейдите в [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Войдите под Google-аккаунтом, от имени которого хотите публиковать расширение.
3. Если вы публикуетесь впервые:
   - Примите соглашение разработчика.
   - Оплатите разовый регистрационный взнос Google ($5).
4. В разделе **Account** заполните контактный e-mail разработчика и подтвердите его (Google пришлёт ссылку на почту).

---

## Шаг 4. Публичный URL для Privacy Policy

Так как расширение использует `host_permissions`, Chrome Web Store требует публично доступную ссылку на политику конфиденциальности.
Готовые тексты уже есть в репозитории:
- `PRIVACY_POLICY.md`
- `docs/privacy-policy.html`

Варианты быстрого размещения публичной ссылки:
- **Вариант A (свой сайт):** залить `docs/privacy-policy.html` на ваш хостинг/домен.
- **Вариант B (GitHub Gist / публичный Pages-репо):** создать публичный Gist с текстом `PRIVACY_POLICY.md` или включить GitHub Pages в отдельном публичном мини-репозитории с `privacy-policy.html`.

---

## Шаг 5. Создание карточки расширения в Developer Dashboard

1. В [Developer Dashboard](https://chrome.google.com/webstore/devconsole) нажмите **+ New Item** (Добавить новый объект).
2. Загрузите файл `dist/cleanpage-adblock-v1.0.0.zip`.

### Вкладка 1: Store listing (Описание в магазине)
- **Language:** выберите `English` (основной, как `default_locale` в `manifest.json`). При желании добавьте локализацию `Russian` через `Add locale`.
- **Title / Summary / Description:** скопируйте готовые тексты из:
  - `store-assets/listing-en.md`
  - `store-assets/listing-ru.md`
- **Category:** `Privacy & Security` (или `Productivity`).
- **Store icon (128x128):** загрузите `store-assets/icons/store-icon-128.png`.
- **Screenshots (1280x800, 24-bit RGB без альфы - уже готовы):** загрузите все 3 файла:
  - `store-assets/screenshot-1-popup-1280x800.png`
  - `store-assets/screenshot-2-options-1280x800.png`
  - `store-assets/screenshot-3-blocking-1280x800.png`
- **Small promo tile (440x280):** загрузите `store-assets/promo-small-440x280.png`.
- **Marquee promo tile (1400x560):** загрузите `store-assets/promo-marquee-1400x560.png`.

### Вкладка 2: Privacy (Конфиденциальность и разрешения)
Скопируйте все готовые обоснования из файла `store-assets/cws-privacy-answers.md`:
- **Single purpose**
- **Permission justifications** (`declarativeNetRequest`, `declarativeNetRequestFeedback`, `storage`, `tabs`, `host_permissions`)
- **Remote code:** выберите **No, I am not using remote code**
- **Data usage:** не отмечайте ни одного типа собираемых данных, поставьте галочки под 3 пунктами сертификации
- **Privacy policy URL:** вставьте публичную ссылку из Шага 4

### Вкладка 3: Distribution (Распространение)
- **Visibility:**
  - `Public` - видно всем в Chrome Web Store
  - `Unlisted` - доступно только по прямой ссылке (удобно для первого релиза или личного использования)
- **Regions:** All regions (или выбранные страны).
- **Pricing:** Free.

---

## Шаг 6. Отправка на модерацию

1. Нажмите **Save draft** (Сохранить черновик) и проверьте, что в левом меню у всех вкладок зелёные галочки (нет незаполненных обязательных полей).
2. Нажмите **Submit for review** (Отправить на проверку).
3. Модерация расширений с `host_permissions` обычно занимает от **1 до 5 рабочих дней**.
4. После одобрения расширение автоматически станет доступно по ссылке из Developer Dashboard (или вы можете выбрать «отложенная публикация вручную»).

---

## Советы для успешного прохождения модерации с 1-го раза
- В расширении нет удалённого кода (`eval`, внешних `<script>`), нет аналитики и трекеров - это снимает 90% причин отказов.
- Все скриншоты и промо-плитки уже приведены к строгому формату 24-bit RGB без альфа-канала.
- При выпуске следующей версии (`1.0.1`, `1.1.0`) обновите `"version"` в `extension/manifest.json` и `package.json`, запустите `npm run check && npm run build` и загрузите новый ZIP через вкладку **Package -> Upload new package**.
