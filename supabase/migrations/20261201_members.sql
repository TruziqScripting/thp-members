-- THP ledenplatform: datamodel (NIET toegepast). Login = Supabase Auth (e-mail).
-- Vervangt voor leden de device_key-variant van academy_entries (THP Tools): zelfde kolommen, maar per lid via auth.uid().
create extension if not exists pgcrypto;

-- Profielen (1 per auth-gebruiker)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_url text,
  role text not null default 'lid' check (role in ('lid','leader','admin')), -- uitbreidbaar zodra de rolstructuur uit ChatGPT er is
  created_at timestamptz not null default now()
);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as
$$ begin insert into public.profiles (id) values (new.id) on conflict do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Academy per lid (zelfde tool-set als THP Tools' schema)
create table if not exists public.member_academy_entries (
  member_id uuid not null references public.profiles on delete cascade default auth.uid(),
  tool text not null check (tool in ('map','challenge','moment','trigger','story','daily')),
  entry_id text not null check (char_length(entry_id) between 1 and 64),
  data jsonb not null check (octet_length(data::text) < 64000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (member_id, tool, entry_id)
);

-- Content en events (beheer vanuit admin Command Center)
create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('pulse','les','artikel','video')),
  title text not null, body jsonb not null default '{}',
  min_role text not null default 'lid', published_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null, starts_at timestamptz not null, location text, details jsonb default '{}',
  published boolean not null default false
);

-- Widget-sleutels: alleen-lezen, per lid, intrekbaar, alleen hash opgeslagen
create table if not exists public.widget_keys (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles on delete cascade default auth.uid(),
  key_hash text not null unique, label text, revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create or replace function public.create_widget_key(p_label text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare k text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.widget_keys (member_id, key_hash, label) values (auth.uid(), encode(extensions.digest(k,'sha256'),'hex'), p_label);
  return k; -- alleen nu getoond
end $$;
create or replace function public.widget_progress(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', p.display_name,
    'counts', (select coalesce(jsonb_object_agg(tool, n), '{}') from (select tool, count(*) n from public.member_academy_entries
               where member_id = p.id and not deleted group by tool) t))
  from public.widget_keys w join public.profiles p on p.id = w.member_id
  where w.key_hash = encode(extensions.digest(p_key,'sha256'),'hex') and w.revoked_at is null
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.member_academy_entries enable row level security;
alter table public.content enable row level security;
alter table public.events enable row level security;
alter table public.widget_keys enable row level security;
revoke all on public.profiles, public.member_academy_entries, public.content, public.events, public.widget_keys from anon;

create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin())
  with check (public.is_admin() or role = (select role from public.profiles where id = auth.uid())); -- leden kunnen hun rol niet ophogen
create policy academy_own on public.member_academy_entries for all to authenticated
  using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy content_read on public.content for select to authenticated using (published_at <= now() or public.is_admin());
create policy content_admin on public.content for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy events_read on public.events for select to authenticated using (published or public.is_admin());
create policy events_admin on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy widget_keys_own on public.widget_keys for select to authenticated using (member_id = auth.uid());
create policy widget_keys_revoke on public.widget_keys for update to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

revoke execute on function public.widget_progress(text) from public; grant execute on function public.widget_progress(text) to anon, authenticated;
revoke execute on function public.create_widget_key(text) from public, anon; grant execute on function public.create_widget_key(text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
create trigger member_academy_touch before insert or update on public.member_academy_entries for each row execute function public.touch();
