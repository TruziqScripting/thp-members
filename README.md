# THP Members

Ledenplatform van THP – The Heart Pulse. Aparte PWA naast het admin **THP Command Center**.
Live: https://truziqscripting.github.io/thp-members/

- Vanilla HTML/CSS/JS, geen build. GitHub Pages.
- Login: Supabase Auth met e-mailcode of magic link (geen wachtwoord).
- Schermen: inloggen → welkom (naam, pijlers) → Home (Academy, Daily Pulse, Content, Events, Voortgang, Profiel) → Profiel (naam, pijlers, donker, uitloggen, account verwijderen) → Werkwijze.
- Data en RLS: zie `docs/DATA-CONTRACT.md`. Auth-instellingen: `docs/SETUP-AUTH.md`. Schema van THP Database: `supabase/migrations/20261201_members.sql`.

## Add-ons
`addons.js` is de registry (zoals `apps.js` in de admin-app). Een add-on registreert zich met
`THPM.register({ id, mount(el, ctx) })`, of lazy via `src`. `ctx` = `{ sb, user, profile, role, esc, toast, go, ic, route }`.
- **Academy** (THP Tools): slot `academy` (hele module, krijgt `ctx.route` = sub-route) of per tool `academy-map`, `academy-challenges`, `academy-timeline`, `academy-triggers`, `academy-story`, `academy-daily`. Data per lid in `member_academy_entries`.
- **Widget** (THP Widget): slot `widget` in Profiel.

## Release
Bij een wijziging: `?v=` in `index.html` en `sw.js` ophogen en `CACHE` in `sw.js` hernoemen.
