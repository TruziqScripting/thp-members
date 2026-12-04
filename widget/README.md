# iPhone-widget voor leden (THP Widget)

Add-on voor het Profiel-slot (`addons.js` → `{ id: 'widget', src: 'widget/member-widget.addon.js?v=10' }`), lazy geladen.
Bron en tests: `/workspace/thp-member-widget` (build: `node src/build.js <deze repo>`; niet hier met de hand bewerken).

| Bestand | Wat |
|---|---|
| `member-widget.addon.js` | registreert `THPM.register({ id: 'widget', mount })`, laadt de rest, mount met `ctx.sb` / `ctx.profile` |
| `member-widget.js` + `.css` | configurator: sleutel maken/intrekken, opties (taal, kleur, quote) met live voorbeeld, "Kopieer mijn script" |
| `scriptable-sim.js` | voert het echte Scriptable-script uit in de browser voor het voorbeeld |
| `member-widget-script.js` | `THP-Member.js` als string (`window.THP_MEMBER_SCRIPT`) voor de kopieerknop |
| `THP-Member.js` | het Scriptable-script zelf (zonder sleutel), ook als download |

Widget-types: **Voortgang** (`widget_progress`: naam, rol, streak, THP Tools (de zeven tools binnen THP Academy: map, challenge, moment, trigger, shock, story, daily), Courses zodra `courses` er is, volgend event + Daily Pulse), **Vandaag** (`widget_today`: habits van vandaag + open to-do's), **Beide** (large: allebei; small/medium tonen Vandaag).
Habits afvinken: in medium/large is elke habit-rij een tik-URL `scriptable:///run/<scriptnaam>?check=<habit-id>&done=1|0`. Scriptable opent kort, roept `widget_check_habit(p_key, p_habit_id, p_done)` aan, werkt de cache bij en sluit (`App.close()`). Een small widget of het script in de app opent een afvinklijst (UITable).
Daily Pulse: de 50 officiële quotes (PROJECT THP — 50 Official Quotes v1.0). Live via `daily_pulse_quote(p_lang, p_date)` (anon, alleen de publieke sleutel, geen widget-sleutel), hooguit één keer per dag en taal opgehaald en bewaard; offline of bij een ongeldig antwoord de ingebouwde kopie van de 50 (zelfde dag → zelfde quote: (dagen sinds 2026-12-03) mod 50 + 1, chronologisch van 1 tot en met 50). Alleen widgets die de quote tonen vragen hem op (Voortgang medium/large/rechthoekig vergrendelscherm).
Supabase: `create_widget_key(p_label)` en `revoke_widget_key(p_id)` (ingelogd), `widget_keys` select eigen rijen (RLS), anon met sleutel: `widget_progress`, `widget_today`, `widget_check_habit`.
De ruwe sleutel staat alleen in het geheugen van de pagina en in het gekopieerde script; nooit in localStorage.

Courses: de widget toont een Courses-regel alleen als `widget_progress` een veld `courses: { done, total, lessons_done?, lessons_total? }` teruggeeft (nu nog niet live).
