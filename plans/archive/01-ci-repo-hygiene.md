# План 01: CI/CD, шаблоны Issues и порядок в репозитории

**Статус:** Выполнен (пункт про `homepage_url` перенесён в `v1.1.0`)  
**Приоритет:** Высокий  
**Оценка:** 1–2 часа  
**Зависимости:** Нет (можно делать сразу, пока `v1.0.0` на модерации в CWS)

---

## Цель

Автоматизировать проверку качества кода и сборку релизных архивов в GitHub Actions, подготовить удобный приём баг-репортов от первых пользователей и убрать мелкие несоответствия в документации и `docs/`.

---

## Задачи

### 1. GitHub Actions CI (`.github/workflows/ci.yml`)
- [x] Создать workflow, запускаемый на `push` в `main` и `pull_request`:
  - `actions/checkout@v4` + `actions/setup-node@v4` (Node 20 LTS)
  - `npm run check` (валидация манифеста, DNR-правил, локалей и все тесты из `tests/`)
  - Проверка актуальности сайта: запустить `npm run build:website` и проверить `git diff --exit-code docs/` (гарантирует, что шаблоны в `scripts/build-website.mjs` не расходятся с закоммиченным HTML в `docs/`)
  - Пробная сборка `npm run build` и проверка, что ZIP создаётся без ошибок и не содержит `_metadata/` или `.DS_Store`

### 2. GitHub Actions Release (`.github/workflows/release.yml`)
- [x] Создать workflow, запускаемый по тегу `v*` (например, `v1.0.0`, `v1.1.0`):
  - Проверить совпадение версии тега с `package.json` и `extension/manifest.json`
  - Выполнить `npm run check && npm run build`
  - Опубликовать GitHub Release (`softprops/action-gh-release` или `gh release create`) с прикреплённым `dist/cleanpage-adblock-v*.zip` и сгенерированными release notes

### 3. Шаблоны GitHub Issues (`.github/ISSUE_TEMPLATE/`)
Кнопка поддержки на `cleanpage.isavin.dev/support.html` ведёт в GitHub Issues — пользователям проще отправлять структурированные репорты:
- [x] `missed-ad.yml` — **Пропущенная реклама / трекер** (поля: URL сайта, тип проблемы: баннер / попап / cookie-окно / видео, включённые категории фильтров, скриншот)
- [x] `broken-site.yml` — **Сломанный сайт / ложное срабатывание** (поля: URL сайта, что именно не работает, помогает ли кнопка «Пауза на этом сайте», версия Chrome и CleanPage)
- [x] `feature-request.yml` — **Предложение новой функции**
- [x] `config.yml` — ссылка на `https://cleanpage.isavin.dev/support.html` и контакты безопасности (`docs/.well-known/security.txt`)

### 4. Уборка дубля политики конфиденциальности и обновление `README.md`
- [x] Разобраться со старым файлом `docs/privacy-policy.html`:
  - Вариант A (рекомендуемый): заменить его на лёгкий HTML-редирект (`<meta http-equiv="refresh" content="0; url=privacy.html">` + `<link rel="canonical" href="https://cleanpage.isavin.dev/privacy.html">`), чтобы старые ссылки не отдавали 404, и добавить тест в `tests/website.test.mjs` или удалить файл полностью, если на него никто не ссылается.
- [x] Обновить `README.md`:
  - Исправить ссылку `docs/privacy-policy.html` → `docs/privacy.html` (строка 36)
  - Добавить бейджи: CI status, версия, лицензия MIT, ссылка на сайт `https://cleanpage.isavin.dev/` и Chrome Web Store (`https://chromewebstore.google.com/detail/joddhdppmoehkliekeoehkgkmellgeei`)
  - Добавить превью интерфейса из `store-assets/` (popup / options)

### 5. Мелкая доработка для будущего релиза
- [ ] _(Перенесено в `v1.1.0`)_ Добавить `"homepage_url": "https://cleanpage.isavin.dev/"` в `extension/manifest.json` (оставлено открытым, чтобы код `extension/` в `main` точно совпадал с отправленным на модерацию `v1.0.0`)

---

## Критерии готовности (Acceptance Criteria)

- [ ] В GitHub Actions зелёный прогон CI на `main` _(проверяется на GitHub после пуша в `origin/main`)_
- [ ] При пуше тега `v1.0.0` (или тестового тега) автоматически создаётся GitHub Release с рабочим ZIP-архивом _(тег `v1.0.0` будет создан после одобрения в CWS)_
- [x] На странице `New Issue` в GitHub отображаются 3 структурированных шаблона
- [x] `npm run check` проходит без ошибок
