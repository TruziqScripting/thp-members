# THP Members — datacontract

Supabase-project `thp-command-center` (ref `jspsfhpuxuqzimhobhfv`). Het schema is van **THP Database**:
`supabase/migrations/20261201_members.sql` (kopie van `/workspace/thp-members/supabase/migrations/`, door THP Database toegepast).
De app gebruikt alleen de **publishable key** (publiek bedoeld) en vertrouwt volledig op RLS. Geen service-role key in de frontend.

## Login
Supabase Auth, e-mail OTP (code) of magic link (PKCE). Geen wachtwoorden. `shouldCreateUser: true` → nieuwe leden maken zelf een account.
Trigger `on_auth_user_created` maakt de rij in `profiles` (role `lid`).

## Wat de app leest/schrijft (v3, schema v2)

| Bron | Lezen | Schrijven |
|---|---|---|
| `profiles` | `id, display_name, avatar_url, role, pillars, membership, membership_until, created_at` (eigen rij) | `display_name`, `pillars` (Academy, Lifestyle en Movement; een bestaande waarde Apparel blijft bewaard, Apparel is mode en merchandise en geen leerpijler). Rol en membership kan een lid niet wijzigen (trigger `private.profiles_guard`) |
| `auth.users.user_metadata` | `display_name` (kopie), oude `pillars` worden bij het laden eenmalig naar `profiles.pillars` gezet en daarna gewist | `display_name` |
| `deletion_requests` | eigen verzoek (`requested_at`) | insert eigen rij bij Account verwijderen |
| `member_academy_entries` | `tool, updated_at` waar `deleted = false` | niets — Academy-module van THP Tools |
| `content` | `id, kind, title, body, min_role, published_at` — `min_role` wordt in de database gefilterd | niets |
| `events` | `id, title, starts_at, ends_at, location, pillar, details, published` (RLS: gepubliceerd of admin). `pillar` is `Academy`, `Lifestyle`, `Movement` of null; `ends_at` is optioneel en nooit voor `starts_at`. `details` = `{ text, url }`. Oude rijen zonder `pillar` vallen terug op `details.pillar`; Movement-hub filtert `pillar = 'Movement'` of (`pillar` null en `details.pillar = 'Movement'`). CC schrijft `pillar` en `ends_at` in de kolommen. |
| `widget_keys` / `create_widget_key()` | `id, label, created_at, revoked_at` van de eigen sleutels (widgetblok, `widget/`) | `create_widget_key(p_label)` → ruwe sleutel (alleen in geheugen, gaat in het gekopieerde script); intrekken = `revoke_widget_key(p_id)` (→ `true`); update-policy staat alleen `label` toe; max 10 actieve sleutels |
| `widget_progress(p_key)` / `widget_today(p_key)` | door de iPhone-widget (`widget/THP-Member.js`, anon + publishable key, sleutel in de POST-body): voortgang `{ name, streak, counts, next_event }` (zonder `role` sinds 12-12) en vandaag `{ date, habits[{id,title,pillar,sort,done}], todos[…] }`, of `null` (onbekend/ingetrokken) | `widget_check_habit(p_key, p_habit_id, p_done)` — alleen de habit van vandaag aan/uit, vanuit een tik in de widget |


### Platform (schema v4_platform, v6 van de app)

| Bron | Lezen | Schrijven | Door |
|---|---|---|---|
| `chat_channels` | `id, slug, name, min_role` (Algemeen, Lifestyle, Movement; Leaders alleen leader/admin) | admin | app (Chat) |
| `chat_messages` | `id, channel_id, member_id, body, deleted, created_at` (laatste 100, `deleted = false`), **Realtime** per kanaal | insert eigen bericht; eigen bericht (of admin: elk) `update deleted = true`; admin mag ook `delete` | app (Chat) |
| `feed_posts` | `*` (o.a. `member_id, body, pillar, image_url, hidden, created_at`); **Realtime**. Komt er een vlag `announcement` / `is_announcement` / `pinned`, dan staat die post bovenaan | insert (UI alleen voor leader/admin); eigen of admin `delete`; admin `update hidden` (alleen admin kan weer zichtbaar maken) | app (Feed, pijlers) |
| `feed_likes` | `post_id, member_id` (tellen + eigen like); **Realtime** | insert/delete eigen like | app |
| `feed_comments` | `*` per post (verborgen alleen voor eigenaar/admin); **Realtime** | insert eigen; eigen of admin `delete`; admin `update hidden` | app |
| `content` | ook `pillar` → Feed en Lifestyle/Movement-feed filteren op pijler | — | app |
| `habits` | `id, title, pillar, target_per_week, archived, sort` (eigen) | THP Tools: insert/update/delete eigen habits (`tools/`) | app leest voor Voortgang/pijlers/Home; **Habit tracker-module (THP Tools)** schrijft |
| `habit_logs` | `habit_id, done_on` (eigen) | THP Tools: upsert/delete eigen log per dag | idem; Voortgang = `member_academy_entries` + `habit_logs` (reeks, deze week) |
| `todos` | `id, title, done, due_date, pillar, sort, done_at, priority, list_id` (eigen) | THP Tools: insert/update/delete (`done` alleen; `done_at` via trigger `todos_done_sync`) | app leest voor Home/Voortgang/pijlers; **To do-module (THP Tools)** schrijft |
| `notes` | `id, title, body, pinned, sort, tags, pillar, created_at, updated_at` (eigen) | THP Tools: insert/update (autosave)/delete | app telt voor Home; **Notes-module (THP Tools)** schrijft |
| `todo_lists` | `id, title, sort` (eigen) | THP Tools: insert/update (hernoemen, volgorde)/delete (taken blijven, `list_id` → null) | To do-module |
| `rpc('my_progress')` | ingelogd lid, eigen voortgang: vorm van `widget_progress` plus `role` (`name, role, streak, counts{tool:n}, next_event, courses{done,total,lessons_done,lessons_total}`) plus `habits{active,done_today,best_streak,checks_7d,items[{done_today,streak}]}`, `todos{open,overdue,due_today,done_7d}`, `notes` (aantal) | — | **Voortgang** gebruikt dit; fallback `THPM.toolsProgress(sb)` (tools/progress.js) |
| `my_progress()` via THP Tools | — | — | `THPM.toolsProgress` (met browser-fallback) |
| `widget_today(p_key)`, `widget_check_habit(p_key, p_habit_id, p_done)` | RPC's voor de iPhone-widget (anon + widget-sleutel) | — | THP Widget |

### THP Academy → Courses (v7)

| Bron | Lezen | Schrijven |
|---|---|---|
| `courses` | `id, slug, title, description, cover_url, pillar, min_membership, sort` — zichtbaarheid (published, `min_role`, `min_membership`) via `private.can_see_course` in RLS | admin |
| `course_lessons` | `id, course_id, module (tekst, groepeert lessen), title, body, file_path, duration_min, sort, published`. THP Academy is tekst: `video_url` blijft in de database maar wordt niet gelezen of getoond. Links in `body`: `[label](#/route)` (in-app) of `[label](https://...)`, verder letterlijke tekst. RLS geeft leden alleen `published`; admins krijgen ook ingetrokken lessen, dus de app toont en telt alleen lessen met `published` niet false en een `module` die niet met `Archief` begint (The Pulse Within 5 weken: oude week 3, 5 en 7 zijn `Archief, was Week N`). Werkblad-regels in `body`: `- Naam: #/route` met optioneel `, voor vraag 1`, `, voor vragen 1 en 2` of een korte toelichting; alleen in-app `#/`-routes worden links | admin |
| `course_progress` | `lesson_id, completed_at` (eigen). Voortgang op ingetrokken lessen blijft bewaard maar telt niet mee in Voortgang, Academy en de course-tellers | "Markeer als gedaan": insert `{ member_id, lesson_id }`; nogmaals tikken: delete eigen rij |
| Storage `course-media` (privé) | `file_path` → `createSignedUrl(path, 3600)`; audio/afbeelding inline, video en overige bestanden als knop Bestand openen | admin |

Routes: `#/academy` (hub: Courses + THP Tools), `#/academy/courses[/<slug>[/<lesson-id>]]` (app; ook add-on `courses`), `#/academy/tools` (Academy-module van THP Tools met de zeven tools (map, challenge, moment, trigger, shock, story, daily); daaronder Persoonlijk: Habit tracker, To do, Notes → `#/a/habits|todo|notes`).
Let op (voor THP Database): de storage-policy `course_media_read` laat elke ingelogde gebruiker elk bestand in `course-media` lezen, ook van lessen of paid-courses die hij niet mag zien. Overweeg de policy te koppelen aan `course_lessons.file_path` + `can_see_course`.

Add-on-slots (`addons.js`): `tools`, `habits`, `todo`, `notes` (Home-tegels, route `#/a/<id>[/<sub>]`, `ctx.route` = sub, `ctx.onLeave(fn)` voor opruimen, bijv. Realtime). Modules registreren met `THPM.register({ id, mount })` en gebruiken exact bovenstaande tabellen. THP Tools vult `habits`, `todo` en `notes` (lazy `tools/thpm-tools.js`, zie `tools/README.md`); `#/a/tools` stuurt door naar `#/academy/tools`.

**Namen van andere leden:** `profiles` is alleen leesbaar voor jezelf en admins, dus leden zien bij anderen in Chat/Feed "Lid". Voorstel aan THP Database: een RPC `member_names(p_ids uuid[]) returns table(id uuid, display_name text, role text)` (security definer in `private`-stijl, alleen naam + rol). De app gebruikt die zodra hij bestaat.
**Feed-posten:** RLS staat elk lid toe een post te plaatsen; de app toont het invoerveld alleen aan leader/admin. Als alleen leaders/admins mogen posten, moet `feed_posts_insert` dat ook in de database afdwingen.

Rollen: `lid` < `leader` < `admin`; admins zien een tegel naar het Command Center. De app roept geen `is_admin()` aan (staat nu in `private`).
Membership: `free` | `paid` (+ `membership_until`), getoond in Profiel; wordt later door admin/webhook (bijv. Whop) gezet.

Alle eerdere voorstellen zijn door THP Database doorgevoerd in `supabase/migrations/20261201_members_v2.sql`.

### Instellingen → Meldingen (v8)

| Bron | Lezen | Schrijven |
|---|---|---|
| `push_subscriptions` | eigen rijen (`endpoint, topics`) | upsert `{ member_id, endpoint, p256dh, auth, app: 'members', device, topics }` op `endpoint`; update `topics`; delete bij uitzetten |
| `notification_settings` | eigen rij | upsert op `member_id`: `enabled, habit_time, reflection_time, daily_pulse_time, pulse_lang (nl/en), quiet_start, quiet_end` |
| `rpc('push_public_key')` | publieke VAPID-sleutel (fallback: vaste publieke sleutel in `app.js`) | — |
| Edge function `thp-push` | — (server/admin) | payload `{ title, body, url, topic, badge, tag }` → `sw.js` toont de melding, zet de app-badge en opent `url` binnen de app |

Topics (vast): `announcements`, `chat`, `habits`, `todo_due`, `daily_reflection`, `daily_pulse`, `content` (v9).
iOS: push werkt alleen in de app vanaf het beginscherm (standalone, iOS 16.4+).

### THP Lifestyle → content (v9)
Contract: `/workspace/thp-brand/content_items-contract.md` (THP Database). Routes: `#/lifestyle` (hub), `#/lifestyle/daily|quotes|insights`, `#/lifestyle/<code>` (detail; push-URL `/#/lifestyle/<code>`). Habits/to do/chat van de pijler blijven op `#/pijler/lifestyle`.

| Bron | Lezen | Schrijven |
|---|---|---|
| `content_items` | gewone select, RLS (`private.can_see_content`: published, `publish_at <= now()`, `min_role`, `min_membership`) filtert: `id, code, category (daily/quote/insight), theme, title, format, publication_type, publish_at, sections, media_path, quote_no`. `sections` daily: `title, message, reflection, action`; insight: `title, introduction, understanding, analysis, application, reflection, conclusion`. Tekst via veilige mini-markdown (eerst escapen, dan alleen vet/cursief/alinea's) | admin (CC) |
| Storage `content-media` (privé) | `media_path` → `createSignedUrl(path, 3600)` | admin |
| `daily_pulse_quotes` | `no, theme_en, theme_nl, text_en, text_nl` (THP Quotes: bladeren per thema op `theme_en`) | admin |
| `rpc('daily_pulse_quote', { p_lang })` | `{ no, total, theme, text }` van vandaag; taal = `notification_settings.pulse_lang` (standaard nl) | — |
| `kb_docs` | `content-daily`, `content-quotes`, `content-insights` (`visibility = members`): de **Purpose**-regel van `body` als korte intro | admin |
| Push-topic `content` | eigen schakelaar "THP Content" in Meldingen; bestaande abonnementen hebben hem niet en krijgen hem pas als het lid hem aanzet | — |

### Inloggen (v8)
Magic link is primair (Site URL `https://truziqscripting.github.io/thp-members/`); de code is optioneel. Daarnaast e-mail + wachtwoord (`signUp`, `signInWithPassword`, `resetPasswordForEmail` → `#/wachtwoord`, `updateUser`).
Nieuw wachtwoord: minimaal 10 tekens + Have I Been Pwned k-anonymity-check (`api.pwnedpasswords.com/range/<5 tekens SHA-1>`, in de CSP).

### THP Movement (feat/movement-hub)
Routes: `#/movement` (alias `#/pijler/movement`), `#/movement/events`, `#/movement/events/<id>`, `#/movement/community`. Intro uit `kb_docs` `pillar-movement`; Community = `feed_posts` met `pillar = 'Movement'` (plaatsen: leader of admin, RLS); Challenges linkt naar `#/academy/challenges`; Cursussen verschijnt zodra er een gepubliceerde `courses`-rij met `pillar = 'Movement'` is; habits en to do's met pijler Movement. Voortgang toont per pijler het aantal habits, open to do's en notes. Er is geen RSVP-tabel.

### Later
`kb_docs` (visibility `members`): pijler-intro's Lifestyle/Movement en onboarding-tekst, markdown gesanitized renderen.
