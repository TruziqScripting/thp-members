# THP Tools: Habit tracker, To do en Notes (THP Members)

THP Academy bestaat uit **Courses** en **THP Tools**. THP Tools = de zeven Academy-tools plus deze drie.

## Routes en laden (op v7)
- `#/academy` (app.js, v7): Courses + THP Tools. `#/academy/tools`: de 7 Academy-tools (`academy/thpm-academy.js`) met daaronder "Persoonlijk": Habit tracker, To do en Notes.
- Die drie openen in de host-slots `#/a/habits`, `#/a/todo[/lists]`, `#/a/notes[/<id|new>]`. `addons.js` geeft de slots `src: 'tools/thpm-tools.js?v=25'`; de module laadt lazy `tools/tools.css` en `tools/progress.js`.
- `#/a/tools` (oude Home-tegel) stuurt door naar `#/academy/tools`.
- `thp-tools` (`THPM_ADDONS`, `placement: 'tools'`) is dezelfde module met eigen hub (3 tegels met voortgangsregel) en routes onder `ctx.base`, voor andere hosts zoals het Command Center.
- In `addons.js` staat alleen een blok onderaan (main-regels ongewijzigd). In `app.js` alleen de Werkwijze-teksten.

## Dialogen, tegels, iOS
- **Dialogen:** nooit native `confirm`/`alert`/`prompt`. `ui()` kiest `THPM.ui` (leden-app) of `THP.ui` (CC) met `confirm({ title, message, confirm: 'Verwijderen', cancel, danger: true })` → `Promise<boolean>`, `alert`, `prompt`, `toast`. Zolang die er niet is: een kleine eigen sheet (`thpUiFallback`, gedeeld via `window.THP_UI_FB`; focus-trap, Esc/achtergrond = annuleren, safe-area, 16px-invoer). Meldingen noemen het item (titel, anders eerste regel of "Note van 30 nov.").
- **Tegels:** host-klassen `.hub-grid`/`.hub-tile`, zodat de globale fix van THP OS & CC geldt. `tools.css` en `academy-base.css` vullen alleen aan: gelijke hoogte per raster, titel max. 2 regels, hover `translateY(-2px)` + schaduw (alleen bij `hover:hover`), druk `scale(.98)`, 150 ms, uit bij `prefers-reduced-motion`.
- **iOS:** velden 16px, tikvlakken ≥ 44px, geen hover-only acties, datumvelden native (`type=date`).

## Data (live schema, project jspsfhpuxuqzimhobhfv, RLS `member_id = auth.uid()`)
| Tabel | De module leest | De module schrijft |
|---|---|---|
| `habits` | `id, title, pillar, target_per_week, archived, sort, created_at` | insert `{title, sort}`; update `title, pillar, target_per_week, archived`; delete (logs gaan mee via cascade) |
| `habit_logs` | `habit_id, done_on` (laatste 400 dagen) | upsert `{habit_id, done_on}` (ignoreDuplicates); delete per `habit_id + done_on` |
| `todos` | `id, title, done, done_at, due_date, pillar, sort, created_at` | insert `{title, due_date, pillar, sort}`; update `done` **en** `done_at` samen, of `title, due_date, pillar`; delete (één of alle `done = true`) |
| `notes` | `id, title, body, pinned, sort, created_at, updated_at` | insert `{title, body, pinned}` bij het eerste teken; update `title, body` (autosave na 600 ms, ook bij weggaan), `pinned`; delete (ook automatisch als een note leeg is gemaakt) |

`member_id` wordt nooit meegestuurd (default `auth.uid()`). "Vandaag" is de datum in Europe/Amsterdam, net als `habit_logs.done_on`, `widget_today` en `widget_check_habit`.

## Voortgang-contract: `THPM.toolsProgress(sb)`
Staat in `tools/progress.js` (±2 KB, los te laden). Het pad staat in `THPM_ADDONS.find(a => a.id === 'thp-tools').progress`.
```js
await THPM.toolsProgress(sb) // → {
//   date: 'JJJJ-MM-DD', habits_total, habits_done_today, best_streak, streaks: [{ id, title, streak }],   // alleen niet-gearchiveerd
//   checks_7d, todos_open, todos_overdue, todos_done, todos_done_7d, notes }
```
- Reeks = aaneengesloten dagen met een vinkje, eindigend vandaag of gisteren (anders 0); dezelfde regel als in `widget_progress`.
- `THPM.toolsDate = { today(), add(dag, n), streak(Set, vandaag) }` is er voor dezelfde datumlogica elders.

## iPhone-widget (THP Widget): live RPC's van THP Database
- `widget_today(p_key)` → `{ date, habits: [{ id, title, pillar, sort, done }], todos: [{ id, title, due_date, pillar, sort }] }`.
  - Todos zijn open (`not done`) en gesorteerd op `sort, due_date`, max 20.
  - Bij een onbekende of ingetrokken sleutel komt er geen rij terug (`null`).
- `widget_check_habit(p_key, p_habit_id, p_done = true)` → `boolean`. Hij zet of wist alleen de log van vandaag voor een eigen, niet-gearchiveerde habit; bij een ongeldige sleutel of habit `false`.
- De module schrijft dezelfde rijen. Een vinkje uit de widget staat dus meteen in de app, en andersom.

## Ook voor het admin Command Center
- Beslissing van THP OS & CC: in het Command Center draaien Academy, Habits, To do en Notes voor Omar op dezelfde login en dezelfde tabellen (`member_academy_entries`, `habits`, `habit_logs`, `todos`, `notes`), met zijn auth-uid. Dus niet op `admin_items`.
- Dezelfde code werkt daar:
  - **Mount:** `THPM.register` / `mount(el, ctx)` met `ctx = { sb, user, esc?, toast?, route, base, home, baseLabel, onLeave? }`, bijvoorbeeld `base: '#/tools'`. Bij `route: ''` toont de module een eigen Tools-hub met drie tegels.
  - **Academy-opslag:** dezelfde Supabase-adapter `membersStore` uit `academy/thpm-academy.js`, in plaats van `state.academy`.
  - **Styling:** het CC heeft de basisklassen van THP Members nodig (`hub-tile`, `list`/`li`, `chip`, `stat`, `sheet`, `btn`, `fl`, `empty`), zoals `academy-base.css`.

## Shock Breakdown Template (7e Academy-tool)
Zit in de Academy-bundel (`academy/academy.min.js`, route `#/academy/shock[/<id>]`), opslag `member_academy_entries` met `tool = 'shock'`.
`member_academy_entries_tool_check` laat live alle zeven tools toe (`map, challenge, moment, trigger, shock, story, daily`), dus ook `'shock'` synct normaal. De lokale terugval in `academy/thpm-academy.js` (rijen van een geweigerde tool blijven op het toestel) blijft alleen als vangnet.
Voortgang telt de tool via de slot `academy-shock` (blok onderaan `addons.js`).

## Pijlers
Keuze en filter in Habits, To do en Notes: alleen **Academy, Lifestyle, Movement** (`PILLARS` in `thpm-tools.js`). THP Apparel is mode en merchandise, geen ontwikkelpijler (kb_docs `pillars-overview`, `pillar-apparel`). Een bestaand item met pijler Apparel houdt die waarde: in het bewerkblad staat hij als huidige optie, zodat opslaan hem niet wist; voor nieuwe items en als filter wordt hij niet aangeboden. De live DB-checks (`habits_pillar_check`, `todos_pillar_check`, `notes_pillar_check`) staan alleen Academy, Lifestyle en Movement toe. Let op: `test/fake-supabase.js` (`PILL`) staat Apparel nog toe en wijkt daarin af van live. Test: `test/pillar-test.js`.

## Kleuren
Alleen de vier Brand Kit-kleuren (besluit Omar, 5 december 2026): `#000000`, `#FFFFFF`, `#F2F2F2`, `#1C1C1C`, plus alfa-varianten van zwart en wit voor gedempte tekst, lijnen en overlays. Geen off-white, geen accent, geen extra UI-tinten. De tools gebruiken alleen de themavariabelen (`--bg`, `--panel`, `--panel2`, `--line`, `--text`, `--sec`, `--mute`) van THP OS & CC (`styles.css`); hun waarden staan daar. Eigen fallbacks en overlays in `tools/*` en `academy/*` gebruiken alleen de vier kleuren of rgba van zwart en wit. Test: `test/brandkit-colors-test.js` (release-gate).

## Schema (geverifieerd, read-only)
De vijf eerdere gaten zijn live opgelost door THP Database en worden gebruikt: `todos.priority` (0–3), `todo_lists` + `todos.list_id` (policy: alleen eigen lijst; on delete set null), `notes.tags` + `notes.pillar`, trigger `todos_done_sync` (de app schrijft alleen `done`), `my_progress()` (bron van `THPM.toolsProgress`, browser-berekening als fallback). Geen open gaten. Ter info: `habits` heeft geen `updated_at`.

## Versie
Live is v25: `tools/thpm-tools.js`, `tools/progress.js` en `tools/tools.css` staan met `?v=25` in de precache van `sw.js` en in `addons.js`; `V` in `thpm-tools.js` is `'25'`. Releases en versieverhoging doet THP OS & CC. Bij een wijziging in `tools/*` gaan bij de volgende release omhoog:
- `sw.js`: cache-naam en de `?v=` in de precache;
- `index.html`: `?v=` van `addons.js` en `app.js`;
- `addons.js`: `?v=` van `tools/thpm-tools.js` en `tools/progress.js`;
- `V` in `thpm-tools.js` (de `?v=` van de css en js).

## Test
```
NODE_PATH=/workspace/thp/node_modules node test/tools-test.js [repo-map]
```
- Draait de echte app (`index.html`) met `test/fake-supabase.js` in plaats van `vendor/supabase-*.js`. Er is geen netwerk en geen database.
- De nep-client doet RLS per lid, gebruikt de kolommen, checks en cascade van het live schema, en geeft een fout bij onbekende kolommen.
- Ook gecontroleerd: geen native dialoog (test faalt bij `confirm`/`alert`/`prompt`), in-app dialoog met naam, annuleren, `THPM.ui` wordt gebruikt zodra die bestaat, gelijke tegelhoogte.

## Notificaties
Topic voor de Daily Reflection-herinnering: `daily_reflection` (nog geen pushcode in deze branch).
