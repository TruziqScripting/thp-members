# THP Members — datacontract

Supabase-project `thp-command-center` (ref `jspsfhpuxuqzimhobhfv`). Het schema is van **THP Database**:
`supabase/migrations/20261201_members.sql` (kopie van `/workspace/thp-members/supabase/migrations/`, door THP Database toegepast).
De app gebruikt alleen de **publishable key** (publiek bedoeld) en vertrouwt volledig op RLS. Geen service-role key in de frontend.

## Login
Supabase Auth, e-mail OTP (code) of magic link (PKCE). Geen wachtwoorden. `shouldCreateUser: true` → nieuwe leden maken zelf een account.
Trigger `on_auth_user_created` maakt de rij in `profiles` (role `lid`).

## Wat de app leest/schrijft

| Bron | Lezen | Schrijven |
|---|---|---|
| `profiles` | `id, display_name, avatar_url, role, created_at` van het eigen lid | `display_name` (eigen rij) |
| `auth.users.user_metadata` | `display_name`, `pillars` (`text[]`: Academy, Lifestyle, Movement, Apparel), `delete_requested_at` | via `auth.updateUser` (alleen voorkeuren, **nooit** gebruikt voor autorisatie) |
| `member_academy_entries` | `tool, updated_at` waar `deleted = false` (tellingen voor Home/Voortgang) | niets — dat doet de Academy-module van THP Tools |
| `content` | `id, kind, title, body, min_role, published_at`; `body`: `{ text, url (https), image }` | niets (beheer vanuit admin Command Center) |
| `events` | `id, title, starts_at, location, details`; `details`: `{ text, url (https) }` | niets |
| `widget_keys` / `create_widget_key()` | — | gereserveerd voor het widgetblok van THP Widget (Profiel-slot) |

Rollen: `lid` < `leader` < `admin`. De app verbergt content met `min_role` boven de eigen rol en toont admins een tegel naar het Command Center.

## Voorstellen voor THP Database (nog niet in het schema)
1. **Pijlers in `profiles`**: kolom `pillars text[] default '{}'` (nu in `user_metadata`). De app kan dan beide lezen.
2. **Account verwijderen**: nu zet de app `user_metadata.delete_requested_at` en logt uit; de admin ziet dit in Auth → Users.
   Beter: tabel `deletion_requests(member_id uuid pk references profiles, requested_at timestamptz default now())` met insert-eigen-rij-RLS,
   of een function in een niet-blootgestelde schema die het lid echt verwijdert.
3. **`content_read` op rol**: filter `min_role` ook server-side, bijv. `using (published_at <= now() and rank(min_role) <= rank(my_role))`.
4. **Membership/betaling** (later, bijv. Whop): kolom `membership text default 'free'` + `membership_until timestamptz`, alleen schrijfbaar door admin/webhook.
