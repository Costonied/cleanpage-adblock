# CleanPage AdBlock — Планы развития (Roadmap)

Подборка готовых планов работ после отправки `v1.0.0` в Chrome Web Store (`Extension ID: joddhdppmoehkliekeoehkgkmellgeei`).
Каждый файл можно брать в работу независимо.

## Обзор направлений

| # | План | Статус | Приоритет | Оценка | Цель |
|---|---|---|---|---|---|
| 1 | [01-ci-repo-hygiene.md](archive/01-ci-repo-hygiene.md) | В архиве (`homepage_url` → `v1.1.0`) | Высокий | 1–2 ч | GitHub Actions CI, авторелизы ZIP, шаблоны Issues, порядок в `README.md` и `docs/` |
| 2 | [02-multi-browser-publishing.md](02-multi-browser-publishing.md) | Не начат | Высокий | 2–4 ч | Бесплатная публикация в Microsoft Edge Add-ons и адаптация сборки под Firefox AMO |
| 3 | [03-filter-lists-expansion.md](03-filter-lists-expansion.md) | В работе (ветка feat/v1.1) | Средний | 3–5 ч | Расширение статических DNR-правил и косметических фильтров к релизу `v1.1.0` |
| 4 | [04-element-picker.md](04-element-picker.md) | Не начат | Средний | 4–6 ч | Интерактивная «пипетка» (Element Picker) для скрытия любых блоков на странице в 1 клик |

## Рекомендуемый порядок

1. **Сразу (пока идёт ревью в CWS):** выполнить план **#1** (CI, шаблоны репортов, уборка дубля `privacy-policy.html`) — **выполнено** (`homepage_url` перенесён в `v1.1.0`).
2. **Сразу после одобрения в CWS (или параллельно):** выполнить первую часть плана **#2** — загрузить готовый `v1.0.0` в **Microsoft Edge Add-ons** (без изменений кода).
3. **Релиз `v1.1.0`:** выполнить планы **#3** (усиленные фильтры + `homepage_url` в `manifest.json`) и **#4** (Element Picker), затем обновить пакет в CWS, Edge и (по плану **#2**) выпустить сборку для Firefox.

## Быстрый чеклист релизного цикла

Для любого нового релиза расширения (`1.0.1`, `1.1.0` и т.д.):
- [ ] Обновить `"version"` в `extension/manifest.json` и `package.json`
- [ ] При изменении счётчиков правил или фич обновить `scripts/build-website.mjs` и выполнить `npm run build:website`
- [ ] Выполнить `npm run check && npm run build`
- [ ] Проверить `dist/cleanpage-adblock-vX.Y.Z.zip` локально в Chrome (`Load unpacked` / тестирование на реальных сайтах)
- [ ] Загрузить ZIP в Chrome Web Store (и Edge / Firefox), создать git-тег `vX.Y.Z`
