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

Rollen: `lid` < `leader` < `admin`; admins zien een tegel naar het Command Center. De app roept geen `is_admin()` aan (staat nu in `private`).
Membership: `free` | `paid` (+ `membership_until`), getoond in Profiel; wordt later door admin/webhook (bijv. Whop) gezet.

Alle eerdere voorstellen zijn door THP Database doorgevoerd in `supabase/migrations/20261201_members_v2.sql`.
