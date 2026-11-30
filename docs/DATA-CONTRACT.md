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
| `profiles` | `id, display_name, avatar_url, role, pillars, membership, membership_until, created_at` (eigen rij) | `display_name`, `pillars` (alleen Academy/Lifestyle/Movement/Apparel). Rol en membership kan een lid niet wijzigen (trigger `private.profiles_guard`) |
| `auth.users.user_metadata` | `display_name` (kopie), oude `pillars` worden bij het laden eenmalig naar `profiles.pillars` gezet en daarna gewist | `display_name` |
| `deletion_requests` | eigen verzoek (`requested_at`) | insert eigen rij bij Account verwijderen |
| `member_academy_entries` | `tool, updated_at` waar `deleted = false` | niets — Academy-module van THP Tools |
| `content` | `id, kind, title, body, min_role, published_at` — `min_role` wordt in de database gefilterd | niets |
| `events` | `id, title, starts_at, location, details` | niets |
| `widget_keys` / `create_widget_key()` | `id, label, created_at, revoked_at` van de eigen sleutels (widgetblok, `widget/`) | `create_widget_key(p_label)` → ruwe sleutel (alleen in geheugen, gaat in het gekopieerde script); intrekken = `revoke_widget_key(p_id)` (→ `true`); update-policy staat alleen `label` toe; max 10 actieve sleutels |
| `widget_progress(p_key)` / `widget_today(p_key)` | door de iPhone-widget (`widget/THP-Member.js`, anon + publishable key, sleutel in de POST-body): voortgang `{ name, role, streak, counts, next_event }` en vandaag `{ date, habits[{id,title,pillar,sort,done}], todos[…] }`, of `null` (onbekend/ingetrokken) | `widget_check_habit(p_key, p_habit_id, p_done)` — alleen de habit van vandaag aan/uit, vanuit een tik in de widget |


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
| `todos` | `id, title, done, due_date, pillar, sort, done_at` (eigen) | THP Tools: insert/update (`done` + `done_at` samen)/delete | app leest voor Home/Voortgang/pijlers; **To do-module (THP Tools)** schrijft |
| `notes` | `id, title, body, pinned, sort, created_at, updated_at` (eigen) | THP Tools: insert/update (autosave)/delete | app telt voor Home; **Notes-module (THP Tools)** schrijft |
| `todos.priority` (smallint 0–3, default 0), `todos.list_id` → `todo_lists` | eigen | THP Tools (UI volgt van THP Tools) | trigger houdt `done` en `done_at` synchroon |
| `todo_lists` | `id, member_id (default auth.uid()), title, sort, created_at, updated_at` (eigen) | THP Tools | lijsten voor to do's |
| `notes.tags` (text[], default `{}`), `notes.pillar` | eigen | THP Tools (UI volgt van THP Tools) | |
| `rpc('my_progress')` | ingelogd lid, eigen voortgang: zelfde vorm als `widget_progress` (`name, role, streak, counts{tool:n}, next_event, courses{done,total,lessons_done,lessons_total}`) plus `habits{active,done_today,best_streak,checks_7d,items[{done_today,streak}]}`, `todos{open,overdue,due_today,done_7d}`, `notes` (aantal) | — | **Voortgang** gebruikt dit; fallback `THPM.toolsProgress(sb)` (tools/progress.js) |
| `widget_today(p_key)`, `widget_check_habit(p_key, p_habit_id, p_done)` | RPC's voor de iPhone-widget (anon + widget-sleutel) | — | THP Widget |

### THP Academy → Courses (v7)

| Bron | Lezen | Schrijven |
|---|---|---|
| `courses` | `id, slug, title, description, cover_url, pillar, min_membership, sort` — zichtbaarheid (published, `min_role`, `min_membership`) via `private.can_see_course` in RLS | admin |
| `course_lessons` | `id, course_id, module (tekst, groepeert lessen), title, body, video_url, file_path, duration_min, sort` (alleen `published`) | admin |
| `course_progress` | `lesson_id, completed_at` (eigen) | "Markeer als gedaan": insert `{ member_id, lesson_id }`; nogmaals tikken: delete eigen rij |
| Storage `course-media` (privé) | `file_path` → `createSignedUrl(path, 3600)`; video/audio/afbeelding inline, anders een knop | admin |

Routes: `#/academy` (hub van de Academy-module: Courses-tegel + sectie THP Tools met de zes tools en Habit tracker, To do, Notes), `#/academy/courses[/<slug>[/<lesson-id>]]` (app, ook geregistreerd als add-on `courses`), `#/academy/habits|todo|notes` (THP Tools). `#/academy/tools` en `#/a/tools` sturen door naar `#/academy`.
Let op (voor THP Database): de storage-policy `course_media_read` laat elke ingelogde gebruiker elk bestand in `course-media` lezen, ook van lessen of paid-courses die hij niet mag zien. Overweeg de policy te koppelen aan `course_lessons.file_path` + `can_see_course`.

Add-on-slots (`addons.js`): `tools`, `habits`, `todo`, `notes` (Home-tegels, route `#/a/<id>[/<sub>]`, `ctx.route` = sub, `ctx.onLeave(fn)` voor opruimen, bijv. Realtime). Modules registreren met `THPM.register({ id, mount })` en gebruiken exact bovenstaande tabellen. THP Tools: Habit tracker, To do en Notes zitten in Academy › THP Tools (`#/academy/habits|todo|notes`); de slots `#/a/tools|habits|todo|notes` sturen daarheen. Zie `tools/README.md` (o.a. `THPM.toolsProgress` en de schema-gaten).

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

Topics (vast): `announcements`, `chat`, `habits`, `todo_due`, `daily_reflection`, `daily_pulse`.
iOS: push werkt alleen in de app vanaf het beginscherm (standalone, iOS 16.4+).

### Inloggen (v8)
Magic link is primair (Site URL `https://truziqscripting.github.io/thp-members/`); de code is optioneel. Daarnaast e-mail + wachtwoord (`signUp`, `signInWithPassword`, `resetPasswordForEmail` → `#/wachtwoord`, `updateUser`).
Nieuw wachtwoord: minimaal 10 tekens + Have I Been Pwned k-anonymity-check (`api.pwnedpasswords.com/range/<5 tekens SHA-1>`, in de CSP).

### Later
`kb_docs` (visibility `members`): pijler-intro's Lifestyle/Movement en onboarding-tekst, markdown gesanitized renderen.
