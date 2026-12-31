-- Archery Calendars: optional club / federation on the signed-in account, and
-- anonymous counts of search terms and club picks (31 Dec 2026).
-- Safe to re-run. Do NOT apply to production until Nathe approves.
-- Run the whole file once in the Supabase SQL editor after the existing
-- profiles / is_admin() setup.

-- ---------------------------------------------------------------------------
-- 1. Optional club and federation on the shared account
-- ---------------------------------------------------------------------------
create table if not exists public.archer_affiliations (
  user_id uuid primary key references auth.users (id) on delete cascade,
  club_name text check (club_name is null or char_length(club_name) between 1 and 120),
  club_id text check (club_id is null or char_length(club_id) between 1 and 80),
  federation text check (federation is null or char_length(federation) between 1 and 120),
  country text check (country is null or country ~ '^[A-Z]{2,3}$'),
  updated_at timestamptz not null default now()
);
alter table public.archer_affiliations enable row level security;

drop policy if exists "affiliation: own read" on public.archer_affiliations;
create policy "affiliation: own read" on public.archer_affiliations
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "affiliation: own insert" on public.archer_affiliations;
create policy "affiliation: own insert" on public.archer_affiliations
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "affiliation: own update" on public.archer_affiliations;
create policy "affiliation: own update" on public.archer_affiliations
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "affiliation: own delete" on public.archer_affiliations;
create policy "affiliation: own delete" on public.archer_affiliations
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.archer_affiliations from anon, authenticated;
grant select, insert, update, delete on public.archer_affiliations to authenticated;

create or replace function public.affiliation_clean(p text, p_max int)
returns text language sql immutable set search_path = public as $$
  select nullif(left(trim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g')), p_max), '');
$$;

create or replace function public.save_archer_affiliation(
  p_club_name text default null,
  p_club_id text default null,
  p_federation text default null,
  p_country text default null
) returns public.archer_affiliations
language plpgsql security definer set search_path = public as $$
declare
  rec public.archer_affiliations;
  club text := public.affiliation_clean(p_club_name, 120);
  fed text := public.affiliation_clean(p_federation, 120);
  cid text := public.affiliation_clean(p_club_id, 80);
  ctry text := upper(nullif(trim(coalesce(p_country, '')), ''));
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if club is not null and (club ~ '@' or club ~* 'https?:' or club ~ '\d{6,}') then
    raise exception 'please use a club name, not an email, link or phone number';
  end if;
  if fed is not null and (fed ~ '@' or fed ~* 'https?:' or fed ~ '\d{6,}') then
    raise exception 'please use a federation name, not an email, link or phone number';
  end if;
  if ctry is not null and ctry !~ '^[A-Z]{2,3}$' then ctry := null; end if;
  if cid is not null and cid !~ '^[a-z0-9-]{1,80}$' then cid := null; end if;
  insert into public.archer_affiliations as a (user_id, club_name, club_id, federation, country, updated_at)
  values (auth.uid(), club, cid, fed, ctry, now())
  on conflict (user_id) do update set
    club_name = excluded.club_name,
    club_id = excluded.club_id,
    federation = excluded.federation,
    country = excluded.country,
    updated_at = now();
  select * into rec from public.archer_affiliations where user_id = auth.uid();
  return rec;
end $$;
grant execute on function public.save_archer_affiliation(text, text, text, text) to authenticated;

-- Keep delete_my_account in step: the affiliation row also cascades from auth.users.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from public.archer_affiliations where user_id = auth.uid();
  delete from public.user_events where user_id = auth.uid();
  delete from public.profiles where id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

-- ---------------------------------------------------------------------------
-- 2. Anonymous demand counts (no user id, no email, no IP, no cookie)
-- ---------------------------------------------------------------------------
create table if not exists public.club_demand_counts (
  term text not null check (char_length(term) between 3 and 80),
  kind text not null check (kind in ('search', 'club_pick', 'profile_club', 'profile_federation')),
  country text not null default '' check (country = '' or country ~ '^[A-Z]{2,3}$'),
  day date not null default ((now() at time zone 'Australia/Perth')::date),
  count integer not null default 1 check (count >= 1),
  primary key (term, kind, country, day)
);
create index if not exists club_demand_counts_day on public.club_demand_counts (day);
alter table public.club_demand_counts enable row level security;

drop policy if exists "demand: admin read" on public.club_demand_counts;
create policy "demand: admin read" on public.club_demand_counts
  for select to authenticated using (public.is_admin());

revoke all on public.club_demand_counts from anon, authenticated;
grant select on public.club_demand_counts to authenticated;

-- Daily write cap only. No IP, no visitor id.
create table if not exists public.club_demand_day (
  day date primary key,
  n integer not null default 0 check (n >= 0)
);
alter table public.club_demand_day enable row level security;
revoke all on public.club_demand_day from anon, authenticated;

create or replace function public.demand_norm(p text)
returns text language sql immutable set search_path = public as $$
  select nullif(left(trim(regexp_replace(lower(trim(coalesce(p, ''))), '[^a-z0-9]+', ' ', 'g')), 80), '');
$$;

create or replace function public.demand_ok(p text)
returns boolean language sql immutable set search_path = public as $$
  select p is not null
    and char_length(p) between 3 and 80
    and p !~ '@'
    and p !~ 'https?'
    and p !~ '[0-9]{5,}'
    and p !~ '^(the|and|for|club|archery|event|events|search)$';
$$;

create or replace function public.record_club_demand(
  p_term text,
  p_kind text,
  p_country text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  t text := public.demand_norm(p_term);
  k text := lower(trim(coalesce(p_kind, '')));
  c text := upper(nullif(trim(coalesce(p_country, '')), ''));
  d date := (now() at time zone 'Australia/Perth')::date;
  day_n int;
  term_n int;
begin
  if k not in ('search', 'club_pick', 'profile_club', 'profile_federation') then return; end if;
  if not public.demand_ok(t) then return; end if;
  if c is not null and c !~ '^[A-Z]{2,3}$' then c := null; end if;
  c := coalesce(c, '');

  insert into public.club_demand_day (day, n) values (d, 0)
    on conflict (day) do nothing;
  select n into day_n from public.club_demand_day where day = d for update;
  if day_n >= 30000 then return; end if;

  select count into term_n from public.club_demand_counts
    where term = t and kind = k and country = c and day = d;
  if coalesce(term_n, 0) >= 300 then return; end if;

  insert into public.club_demand_counts (term, kind, country, day, count)
  values (t, k, c, d, 1)
  on conflict (term, kind, country, day)
  do update set count = public.club_demand_counts.count + 1
  where public.club_demand_counts.count < 300;

  update public.club_demand_day set n = n + 1 where day = d;
end $$;
grant execute on function public.record_club_demand(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Weekly overseas summary (Monday week start, Perth time)
-- ---------------------------------------------------------------------------
create or replace view public.club_demand_weekly
with (security_invoker = true) as
select
  (day - ((extract(dow from day)::int + 6) % 7))::date as week_start,
  term,
  kind,
  nullif(country, '') as country,
  sum(count)::int as count
from public.club_demand_counts
group by 1, 2, 3, 4;

create or replace view public.club_demand_overseas_weekly
with (security_invoker = true) as
select week_start, term, kind, country, count
from public.club_demand_weekly
where (country is not null and country not in ('AUS', 'AU'))
   or (country is null and kind = 'search');

revoke all on public.club_demand_weekly from anon, authenticated;
revoke all on public.club_demand_overseas_weekly from anon, authenticated;
grant select on public.club_demand_weekly to authenticated;
grant select on public.club_demand_overseas_weekly to authenticated;

create or replace function public.club_demand_weekly_report(p_week_start date default null)
returns table (week_start date, term text, kind text, country text, count int)
language plpgsql stable security definer set search_path = public as $$
declare
  w date;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  w := coalesce(
    p_week_start,
    ((now() at time zone 'Australia/Perth')::date
      - ((extract(dow from (now() at time zone 'Australia/Perth')::date)::int + 6) % 7)
      - 7)
  );
  return query
    select v.week_start, v.term, v.kind, v.country, v.count
    from public.club_demand_overseas_weekly v
    where v.week_start = w
    order by v.count desc, v.kind, v.term;
end $$;
grant execute on function public.club_demand_weekly_report(date) to authenticated;
