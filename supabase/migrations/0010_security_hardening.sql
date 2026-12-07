-- Security hardening (7 Dec 2026), from a full review of the live database.

-- 1. profile_names let any signed-in user rename or delete other people's profiles.
--    The view ran with its owner's rights and was writable, so it skipped row-level security.
--    Rebuilt read-only, without the role column (no need to tell anyone who the admins are).
drop view if exists public.profile_names;
create view public.profile_names with (security_barrier = true) as
  select id, full_name, avatar_url from public.profiles;
comment on view public.profile_names is
  'Read-only names and photos, so sellers and influencers can see who they work with. Never make this writable.';
revoke all on public.profile_names from public, anon, authenticated;
grant select on public.profile_names to authenticated;

-- 2. seller_profiles was readable by anyone, including the payment account id and KYC status.
--    Visitors and other users now see only the public brand details.
revoke select on public.seller_profiles from anon, authenticated;
grant select (user_id, brand_name, bio, gstin, verified, created_at, updated_at)
  on public.seller_profiles to anon, authenticated;

-- 3. Remove powers the website never uses. Row-level security already blocked these,
--    so this is a second lock on the same door.
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p')
  loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Visitors who are not logged in never write to any table directly.
revoke insert, update, delete on public.hubs, public.settings, public.influencer_channels from anon;

-- Waitlist: visitors add themselves only through join_waitlist(); admins read and remove.
revoke all on public.waitlist from anon, authenticated;
grant select, delete on public.waitlist to authenticated;
