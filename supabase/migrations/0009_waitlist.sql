-- Waitlist: people who sign up before the marketplace opens.
-- Visitors never read or write this table directly. They can only call join_waitlist(),
-- and only admins can read the list.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  kind text not null default 'seller' check (kind in ('seller', 'influencer', 'buyer')),
  about text check (char_length(about) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index waitlist_email_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

create policy "Admins read the waitlist" on public.waitlist
  for select to authenticated using ((select public.is_admin()));

create policy "Admins remove waitlist entries" on public.waitlist
  for delete to authenticated using ((select public.is_admin()));

-- Adds someone to the waitlist. Signing up again with the same email updates the entry
-- instead of making a duplicate.
create or replace function public.join_waitlist(p_name text, p_email text, p_kind text, p_about text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.waitlist (full_name, email, kind, about)
  values (trim(p_name), lower(trim(p_email)), coalesce(nullif(p_kind, ''), 'seller'), nullif(trim(p_about), ''))
  on conflict (lower(email)) do update
    set full_name = excluded.full_name,
        kind = excluded.kind,
        about = coalesce(excluded.about, public.waitlist.about),
        updated_at = now();
end;
$$;

revoke all on function public.join_waitlist(text, text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text, text) to anon, authenticated;
