-- THP Members v2: voorstellen uit docs/DATA-CONTRACT.md (THP OS & CC)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create or replace function private.my_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;
create or replace function private.role_rank(r text) returns int language sql immutable set search_path = '' as
$$ select case r when 'lid' then 1 when 'leader' then 2 when 'admin' then 3 else 99 end $$;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Kolommen
alter table public.profiles
  add column if not exists pillars text[] not null default '{}'
    check (pillars <@ array['Academy','Lifestyle','Movement','Apparel']::text[]),
  add column if not exists membership text not null default 'free' check (membership in ('free','paid')),
  add column if not exists membership_until timestamptz;
alter table public.content add constraint content_min_role_chk check (min_role in ('lid','leader','admin'));

-- Policies opnieuw op private.*
drop policy if exists profiles_self on public.profiles;
drop policy if exists profiles_update on public.profiles;
drop policy if exists content_read on public.content;
drop policy if exists content_admin on public.content;
drop policy if exists events_read on public.events;
drop policy if exists events_admin on public.events;
drop function if exists public.is_admin();

create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid() or private.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or private.is_admin()) with check (id = auth.uid() or private.is_admin());
create policy content_read on public.content for select to authenticated
  using (private.is_admin() or (published_at <= now() and private.role_rank(min_role) <= private.role_rank(private.my_role())));
create policy content_admin on public.content for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy events_read on public.events for select to authenticated using (published or private.is_admin());
create policy events_admin on public.events for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Leden kunnen rol en membership niet zelf wijzigen (alleen admin of service role/webhook)
create or replace function private.profiles_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    new.role := old.role; new.membership := old.membership; new.membership_until := old.membership_until; new.id := old.id;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function private.profiles_guard();

-- Verwijderverzoeken
create table if not exists public.deletion_requests (
  member_id uuid primary key references public.profiles on delete cascade default auth.uid(),
  requested_at timestamptz not null default now()
);
alter table public.deletion_requests enable row level security;
revoke all on public.deletion_requests from anon;
create policy deletion_insert_own on public.deletion_requests for insert to authenticated with check (member_id = auth.uid());
create policy deletion_select on public.deletion_requests for select to authenticated using (member_id = auth.uid() or private.is_admin());
create policy deletion_admin_delete on public.deletion_requests for delete to authenticated using (private.is_admin() or member_id = auth.uid());
