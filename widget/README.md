# iPhone-widget voor leden (THP Widget)

Add-on voor het Profiel-slot (`addons.js` → `{ id: 'widget', src: 'widget/member-widget.addon.js?v=1' }`), lazy geladen.
Bron en tests: `/workspace/thp-member-widget` (build: `node src/build.js <deze repo>`; niet hier met de hand bewerken).

| Bestand | Wat |
|---|---|
| `member-widget.addon.js` | registreert `THPM.register({ id: 'widget', mount })`, laadt de rest, mount met `ctx.sb` / `ctx.profile` |
| `member-widget.js` + `.css` | configurator: sleutel maken/intrekken, opties (taal, kleur, quote) met live voorbeeld, "Kopieer mijn script" |
| `scriptable-sim.js` | voert het echte Scriptable-script uit in de browser voor het voorbeeld |
| `member-widget-script.js` | `THP-Member.js` als string (`window.THP_MEMBER_SCRIPT`) voor de kopieerknop |
| `THP-Member.js` | het Scriptable-script zelf (zonder sleutel), ook als download |

Supabase: `create_widget_key(p_label)` (ingelogd), `widget_keys` select/update eigen rijen (RLS), `widget_progress(p_key)`.
Intrekken probeert eerst `revoke_widget_key(p_id)` (voorstel aan THP Database) en valt terug op `update({ revoked_at })`.
De ruwe sleutel staat alleen in het geheugen van de pagina en in het gekopieerde script; nooit in localStorage.
