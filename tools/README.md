# THP Tools: Habit tracker, To do en Notes (THP Members)

THP Academy bestaat uit **Courses** en **THP Tools**. THP Tools = de zes Academy-tools plus deze drie.

## Routes en laden
- `#/academy`: de Academy-hub (`academy/thpm-academy.js`). Bovenaan de Courses-tegel, daaronder de sectie "THP Tools" met 6 + 3 tegels. De tegelregels komen uit `THPM.toolsProgress`.
- `#/academy/habits`, `#/academy/todo`, `#/academy/notes`, `#/academy/notes/<id|new>`: `thpm-academy.js` mount hier de add-on `thp-tools`. Die laadt lazy `tools/thpm-tools.js`, `tools/tools.css` en `tools/progress.js`.
- `#/academy/courses` is een **vrij slot**. Een add-on met `id: 'courses'` (`THPM.register({ id: 'courses', mount(el, ctx) })`, eventueel met `src`) wordt daar gemount, met `ctx.route` = het pad na `courses/`. Zolang die er niet is, staat er "Binnenkort".
- De v6-slots `#/a/tools`, `#/a/habits`, `#/a/todo` en `#/a/notes` (Home-tegels, links in Voortgang en op de pijlerpagina's) sturen door naar de routes hierboven. Dat staat in het blok onderaan `addons.js`; de regels van main zijn niet aangepast.
- In `addons.js` is alleen een blok onderaan toegevoegd. In `app.js` alleen: het Academy-label "9 tools" en de Werkwijze-teksten. Er is geen nieuwe route nodig.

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

## Schema-gaten (niet omzeild, voor THP Database)
1. **To do: geen prioriteit.** Er is geen kolom; simpele prioriteit kan pas na bijvoorbeeld `todos.priority smallint default 0 check (priority between 0 and 2)`. Daarna nog in de module en in `widget_today`.
2. **To do: geen lijsten.** Er is geen `list_id` of lijsttabel; groeperen kan nu alleen op pijler (filterchips).
3. **Notes: geen tags en geen pijler.** Voor tags is bijvoorbeeld `notes.tags text[] default '{}'` nodig, voor een pijler `notes.pillar` met dezelfde check als `todos`. Zoeken werkt nu op titel en tekst.
4. **`todos.done` en `todos.done_at` zijn dubbel.** De app zet ze altijd samen, maar de database dwingt dat niet af. Voorstel: trigger `done_at := case when done then coalesce(done_at, now()) end`, of een check `(done) = (done_at is not null)`. `widget_today` filtert op `done`, Voortgang telt op `done_at`.
5. **`habits` heeft geen `updated_at`.** Niet nodig voor de app; alleen ter info voor sync of CC.
6. **Geen voortgangs-RPC voor ingelogde leden.** Voortgang rekent nu in de browser (`THPM.toolsProgress`). `widget_progress` bevat geen habit-reeksen of to do-cijfers. Als de widget die wil tonen, moet THP Database `widget_progress` (of `widget_today`) uitbreiden met dezelfde reeksregel.

## Versie
Er is geen versie verhoogd. Bij de volgende release (door THP OS & CC):
- `sw.js`: cache-naam en `?v=`;
- `index.html`: `?v=` van `addons.js` en `app.js`;
- `addons.js`: `?v=` van `academy/thpm-academy.js` (gewijzigd), plus `tools/thpm-tools.js?v=1` en `tools/progress.js?v=1` (en `V` in `thpm-tools.js` voor de css/js) zodra die veranderen.

## Test
```
NODE_PATH=/workspace/thp/node_modules node test/tools-test.js [repo-map]
```
- Draait de echte app (`index.html`) met `test/fake-supabase.js` in plaats van `vendor/supabase-*.js`. Er is geen netwerk en geen database.
- De nep-client doet RLS per lid, gebruikt de kolommen, checks en cascade van het live schema, en geeft een fout bij onbekende kolommen.
