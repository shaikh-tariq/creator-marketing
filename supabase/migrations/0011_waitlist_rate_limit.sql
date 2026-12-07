-- Waitlist rate limit (7 Dec 2026).
--
-- 1. Only the website may add to the waitlist. join_waitlist() now needs a secret that only
--    the website's server knows (Vercel env var WAITLIST_SECRET). Calls straight to the
--    database API without it are refused, so nobody can skip the limits below.
-- 2. At most 5 attempts per visitor (by IP address) per hour.
-- 3. At most 200 attempts in total per hour, so a flood from many addresses is still capped.
--
-- IP addresses are never stored as-is: only a one-way scrambled version, kept for 1 day.
-- The secret's value is NOT in this file. It is set once with:
--   insert into private.app_secrets (name, value) values ('waitlist', '<secret>')
--   on conflict (name) do update set value = excluded.value;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.app_secrets (
  name text primary key,
  value text not null
);
revoke all on private.app_secrets from public, anon, authenticated;

create table if not exists private.waitlist_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists waitlist_attempts_ip_time on private.waitlist_attempts (ip_hash, created_at);
create index if not exists waitlist_attempts_time on private.waitlist_attempts (created_at);
revoke all on private.waitlist_attempts from public, anon, authenticated;

drop function if exists public.join_waitlist(text, text, text, text);

create or replace function public.join_waitlist(
  p_name text, p_email text, p_kind text, p_about text, p_ip text, p_secret text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ip_key text := md5('cm-waitlist:' || coalesce(nullif(trim(p_ip), ''), 'unknown'));
  per_ip int;
  overall int;
begin
  if p_secret is null or p_secret is distinct from (select value from private.app_secrets where name = 'waitlist') then
    raise exception 'Not allowed';
  end if;

  -- Forget attempts older than a day.
  delete from private.waitlist_attempts where created_at < now() - interval '1 day';

  insert into private.waitlist_attempts (ip_hash) values (ip_key);
  select count(*) into per_ip from private.waitlist_attempts
    where ip_hash = ip_key and created_at > now() - interval '1 hour';
  select count(*) into overall from private.waitlist_attempts
    where created_at > now() - interval '1 hour';

  if per_ip > 5 or overall > 200 then
    raise exception 'RATE_LIMITED';
  end if;

  insert into public.waitlist (full_name, email, kind, about)
  values (trim(p_name), lower(trim(p_email)), coalesce(nullif(p_kind, ''), 'seller'), nullif(trim(p_about), ''))
  on conflict (lower(email)) do update
    set full_name = excluded.full_name,
        kind = excluded.kind,
        about = coalesce(excluded.about, public.waitlist.about),
        updated_at = now();
end;
$$;

revoke all on function public.join_waitlist(text, text, text, text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text, text, text, text) to anon, authenticated;
