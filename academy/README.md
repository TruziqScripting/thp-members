# THP Academy in THP Members

- `addons.js` heeft één regel extra: het item `academy` krijgt `src: 'academy/thpm-academy.js?v=5'`. Die module laadt pas bij het eerste bezoek aan `#/academy`. Daarna roept hij `THPM.register({ id: 'academy', mount(el, ctx) })` aan en laadt `academy-base.css`, `academy.min.css` en `academy.min.js`. De laatste twee zijn dezelfde bestanden als in THP OS / Command Center.
- Opslag: `member_academy_entries`, met per tool en per item één rij (`member_id`, `tool`, `entry_id`, `data`, `deleted`). Er zijn alleen eigen rijen via RLS; schrijven gaat via `upsert` met een vertraging van 0,8 s. Er wordt alleen `ctx.sb` en `ctx.user` gebruikt.
- `app.js`: de router accepteert `#/academy/<tool>/<id>` en Werkwijze heeft uitleg per tool.
- **Versie nog NIET verhoogd.** De SW werkt cache-first, dus bij de volgende release (door THP OS & CC) moet de versie omhoog in:
  - `sw.js` (cache-naam en `?v=`);
  - `index.html` (`?v=` van `app.js` en `addons.js`, en de rest volgens de normale bump);
  - `addons.js` (`?v=` van eventuele `src`-scripts, als die module verandert).
  Een wijziging in `academy/*` vraagt een hogere `?v=` in de `src`-regel van `addons.js` (nu `v=1`), plus `V` in `thpm-academy.js` (de `?v=` van de css en js).
