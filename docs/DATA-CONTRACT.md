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
| `widget_progress(p_key)` | door de iPhone-widget (`widget/THP-Member.js`, anon + publishable key, sleutel in de POST-body): `{ name, counts, next_event }` of `null` (onbekend/ingetrokken); optioneel `role`, `streak` | — |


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
| `widget_today(p_key)`, `widget_check_habit(p_key, p_habit_id, p_done)` | RPC's voor de iPhone-widget (anon + widget-sleutel) | — | THP Widget |

Add-on-slots (`addons.js`): `tools`, `habits`, `todo`, `notes` (Home-tegels, route `#/a/<id>[/<sub>]`, `ctx.route` = sub, `ctx.onLeave(fn)` voor opruimen, bijv. Realtime). Modules registreren met `THPM.register({ id, mount })` en gebruiken exact bovenstaande tabellen. THP Tools: Habit tracker, To do en Notes zitten in Academy › THP Tools (`#/academy/habits|todo|notes`); de slots `#/a/tools|habits|todo|notes` sturen daarheen. Zie `tools/README.md` (o.a. `THPM.toolsProgress` en de schema-gaten).

**Namen van andere leden:** `profiles` is alleen leesbaar voor jezelf en admins, dus leden zien bij anderen in Chat/Feed "Lid". Voorstel aan THP Database: een RPC `member_names(p_ids uuid[]) returns table(id uuid, display_name text, role text)` (security definer in `private`-stijl, alleen naam + rol). De app gebruikt die zodra hij bestaat.
**Feed-posten:** RLS staat elk lid toe een post te plaatsen; de app toont het invoerveld alleen aan leader/admin. Als alleen leaders/admins mogen posten, moet `feed_posts_insert` dat ook in de database afdwingen.

Rollen: `lid` < `leader` < `admin`; admins zien een tegel naar het Command Center. De app roept geen `is_admin()` aan (staat nu in `private`).
Membership: `free` | `paid` (+ `membership_until`), getoond in Profiel; wordt later door admin/webhook (bijv. Whop) gezet.

Alle eerdere voorstellen zijn door THP Database doorgevoerd in `supabase/migrations/20261201_members_v2.sql`.
