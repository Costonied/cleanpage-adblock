# CleanPage AdBlock — Планы развития (Roadmap)

Подборка планов работ после публикации `v1.0.0` в Chrome Web Store (`Extension ID: joddhdppmoehkliekeoehkgkmellgeei`).
Каждый файл можно брать в работу независимо.

## Обзор направлений

| # | План | Статус | Приоритет | Оценка | Цель |
|---|---|---|---|---|---|
| 1 | [01-ci-repo-hygiene.md](archive/01-ci-repo-hygiene.md) | В архиве (выполнен) | Высокий | 1–2 ч | GitHub Actions CI, авторелизы ZIP, шаблоны Issues, порядок в `README.md` и `docs/` |
| 2 | [02-multi-browser-publishing.md](02-multi-browser-publishing.md) | Не начат | Высокий | 2–4 ч | Бесплатная публикация в Microsoft Edge Add-ons и адаптация сборки под Firefox AMO |
| 3 | [03-filter-lists-expansion.md](archive/03-filter-lists-expansion.md) | В архиве (`v1.1.0`) | Средний | 3–5 ч | Расширение статических DNR-правил и косметических фильтров к релизу `v1.1.0` |
| 4 | [04-element-picker.md](04-element-picker.md) | Не начат (`v1.2.0`) | Средний | 4–6 ч | Интерактивная «пипетка» (Element Picker) для скрытия любых блоков на странице в 1 клик |

## Рекомендуемый порядок

1. **План #1** (CI, шаблоны репортов, уборка дубля `privacy-policy.html`, `homepage_url` в `v1.1.0`) — **выполнено**.
2. **План #3** (усиленные фильтры + косметическая блокировка и схлопывание пустых контейнеров) — **выполнено в `v1.1.0`**.
3. **Сразу после релиза `v1.1.0` в CWS:** выполнить первую часть плана **#2** — загрузить готовый `dist/cleanpage-adblock-v1.1.0.zip` в **Microsoft Edge Add-ons** (без изменений кода).
4. **Релиз `v1.2.0`:** выполнить план **#4** (Element Picker) и вторую часть плана **#2** (сборка и публикация для Firefox AMO).

## Быстрый чеклист релизного цикла

Для любого нового релиза расширения (`1.0.1`, `1.1.0` и т.д.):
- [ ] Обновить `"version"` в `extension/manifest.json` и `package.json`
- [ ] При изменении счётчиков правил или фич обновить `scripts/build-website.mjs` и выполнить `npm run build:website`
- [ ] Выполнить `npm run check && npm run build`
- [ ] Проверить `dist/cleanpage-adblock-vX.Y.Z.zip` локально в Chrome (`Load unpacked` / тестирование на реальных сайтах)
- [ ] Загрузить ZIP в Chrome Web Store (и Edge / Firefox), создать git-тег `vX.Y.Z`
