# THP Members — beveiliging

## Vaste eisen per release
- **CSP** als meta in `index.html`: `script-src 'self'` (geen inline scripts of handlers; `boot.js` en `theme.js` zijn losse bestanden), verbindingen alleen naar `'self'` en de Supabase-URL (https + wss), fonts en stylesheets alleen van `'self'` (fonts self-hosted in `assets/fonts`), frames alleen voor de Daily Pulse-widget (truziqscripting.github.io), YouTube (nocookie) en Vimeo, afbeeldingen en media alleen `'self'`, `data:`/`blob:` en Supabase Storage, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
  **Tijdelijk `'unsafe-eval'` in `script-src`**: de widget-preview (`widget/scriptable-sim.js`) voert het Scriptable-script uit met `new AsyncFunction(bron)`. De bron is ons eigen statische bestand (geen gebruikersdata) en inline scripts blijven geblokkeerd, dus XSS via HTML kan nog steeds niets uitvoeren. Verzoek aan THP Widget: de simulator eval-vrij maken (voorgecompileerde functie), daarna `'unsafe-eval'` schrappen.
  `style-src` staat `'unsafe-inline'` toe voor `style="width:…"`-attributen (voortgangsbalken); scripts niet.
  Nieuwe CDN of host? Eerst hier en in de CSP toevoegen.
- **Escapen**: alle data uit de database gaat door `esc()` (of `text()` = `esc` + `<br>`) voordat het in `innerHTML` komt. URL's uit de database worden alleen gebruikt als ze met `https://` beginnen.
- **Release-gate**: `test/release-gate.sh` (syntax, THP Tools-tests, THP Widget-tests + integratie, smoke-test met SW, routes, CSP-schendingen en console-fouten). Pas pushen als alles slaagt; daarna de smoke-test live.
- **Tag per release** (`members-vN`) zodat terugrollen kan: `git revert`/`git checkout members-vN -- .` en opnieuw pushen.
- **Geen geheimen** in de frontend: alleen de publieke Supabase-sleutel (`sb_publishable_…`) en de publieke VAPID-sleutel. Alles verder via RLS.

## XSS-audit v8
Gecontroleerd: `app.js`, `academy/thpm-academy.js` + `academy.min.js`, `tools/thpm-tools.js`, `widget/*.js`.
- Chat (kanaalnamen, berichten, laatste bericht), Feed (posts, reacties, namen), Content, Events, Courses (titel, beschrijving, module, lestekst) en Profiel: overal `esc()`/`text()` of `textContent`. Geen onge-escapete velden gevonden.
- URL-attributen: `content.url`, `events.url`, `feed_posts.image_url`, `courses.cover_url` waren al beperkt tot `https://`; **gerepareerd**: `content.image` en `course_lessons.video_url` (via `mediaHtml`) nu ook alleen `https://` (voorkomt `javascript:`-URL's).
- THP Tools (habits, to do's, notes): eigen `esc()` op titels, tekst en pijlers; datums komen uit `date`-kolommen.
- THP Widget: sleutel-labels en teksten via `esc()`.
- **Gerepareerd**: inline `oninput` in `academy.min.js` (range-slider) vervangen door `data-out` + gedelegeerde listener; inline scripts en `onload`/`onclick` uit `index.html` gehaald (vereist voor de CSP).
- Restrisico: `feed_posts` insert is volgens RLS voor elk lid toegestaan (de app toont het invoerveld alleen aan leader/admin). Inhoud wordt wel ge-escaped, maar THP Database moet `feed_posts_insert` beperken tot leader/admin.
- Restrisico: storage-policy `course_media_read` geeft elke ingelogde gebruiker leestoegang tot alle bestanden in `course-media` (ook van paid-courses).
