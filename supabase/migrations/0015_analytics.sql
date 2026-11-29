-- Anonymous page-view tracking + one admin-only analytics function. Safe to rerun.
-- No IP address is stored: only the country/city Vercel derives from it.

create table if not exists page_views (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  visitor      text not null check (length(visitor) between 8 and 64),
  session      text not null check (length(session) between 8 and 64),
  path         text not null check (length(path) <= 300),
  source       text not null default 'direct' check (length(source) <= 60),
  referrer     text check (length(referrer) <= 200),
  utm_source   text check (length(utm_source) <= 100),
  utm_medium   text check (length(utm_medium) <= 100),
  utm_campaign text check (length(utm_campaign) <= 100),
  country      text check (length(country) <= 8),
  region       text check (length(region) <= 60),
  city         text check (length(city) <= 80),
  device       text check (device in ('mobile', 'tablet', 'desktop')),
  browser      text check (length(browser) <= 40),
  os           text check (length(os) <= 40),
  user_id      uuid references profiles(id) on delete set null
);
create index if not exists page_views_created_idx on page_views (created_at);

alter table page_views enable row level security;
-- Anyone may record a visit (as themselves or anonymously); nobody reads rows directly.
drop policy if exists "page_views insert" on page_views;
create policy "page_views insert" on page_views for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

create or replace function admin_analytics(days int default 30) returns jsonb
language plpgsql security definer set search_path = public stable as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(days, 365)));
  prev  timestamptz := since - make_interval(days => greatest(1, least(days, 365)));
  result jsonb;
begin
  if not is_admin() then raise exception 'admins only'; end if;

  with v as (
    -- Visits in range, without the admins' own browsing.
    select pv.*, (pv.created_at at time zone 'Africa/Cairo') as local_at
    from page_views pv
    left join profiles p on p.id = pv.user_id
    where pv.created_at >= since and coalesce(p.role::text, '') <> 'admin'
  ),
  firsts as (
    -- The first view of each session tells where that visit came from.
    select distinct on (session) * from v order by session, created_at
  )
  select jsonb_build_object(
    'views',      (select count(*) from v),
    'visitors',   (select count(distinct visitor) from v),
    'sessions',   (select count(distinct session) from v),
    'members',    (select count(distinct user_id) from v),
    'live',       (select count(distinct visitor) from page_views where created_at >= now() - interval '5 minutes'),
    'today',      (select count(distinct visitor) from v where local_at::date = (now() at time zone 'Africa/Cairo')::date),
    'prev_visitors', (
      select count(distinct pv.visitor) from page_views pv left join profiles p on p.id = pv.user_id
      where pv.created_at >= prev and pv.created_at < since and coalesce(p.role::text, '') <> 'admin'
    ),
    'bounce', (
      select round(100.0 * count(*) filter (where n = 1) / nullif(count(*), 0))
      from (select count(*) n from v group by session) s
    ),
    'pages_per_session', (select round(count(*)::numeric / nullif(count(distinct session), 0), 1) from v),
    'daily', (
      -- Every day in range (zeros included), with views, visitors and sign-ups.
      select jsonb_agg(jsonb_build_object(
        'd', g.d::date,
        'views', (select count(*) from v where local_at::date = g.d::date),
        'visitors', (select count(distinct visitor) from v where local_at::date = g.d::date),
        'signups', (select count(*) from profiles where role <> 'admin' and (created_at at time zone 'Africa/Cairo')::date = g.d::date)
      ) order by g.d::date)
      from generate_series((since at time zone 'Africa/Cairo')::date, (now() at time zone 'Africa/Cairo')::date, interval '1 day') as g(d)
    ),
    'hours', (
      select coalesce(jsonb_agg(jsonb_build_object('h', h, 'n', n) order by h), '[]')
      from (select extract(hour from local_at)::int h, count(*) n from v group by 1) x
    ),
    'pages', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n, 'u', u) order by n desc), '[]')
      from (
        select regexp_replace(path, '[0-9a-f]{8}-[0-9a-f-]{27}', ':id', 'g') k, count(*) n, count(distinct visitor) u
        from v group by 1 order by 2 desc limit 15
      ) x
    ),
    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select source k, count(distinct visitor) n from firsts group by 1) x
    ),
    'referrers', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select referrer k, count(*) n from firsts where referrer is not null group by 1 order by 2 desc limit 10) x
    ),
    'campaigns', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (
        select concat_ws(' / ', utm_source, utm_medium, utm_campaign) k, count(distinct visitor) n
        from firsts where utm_source is not null or utm_campaign is not null group by 1 order by 2 desc limit 10
      ) x
    ),
    'countries', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(country, '?') k, count(distinct visitor) n from v group by 1 order by 2 desc limit 10) x
    ),
    'cities', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(city, region, '?') k, count(distinct visitor) n from v group by 1 order by 2 desc limit 12) x
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(device, '?') k, count(distinct visitor) n from v group by 1) x
    ),
    'browsers', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(browser, '?') k, count(distinct visitor) n from v group by 1 order by 2 desc limit 8) x
    ),
    'os', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(os, '?') k, count(distinct visitor) n from v group by 1 order by 2 desc limit 8) x
    ),
    -- Platform activity
    'signups', (select count(*) from profiles where created_at >= since and role <> 'admin'),
    'signups_by_role', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select role::text k, count(*) n from profiles where created_at >= since and role <> 'admin' group by 1) x
    ),
    'users_by_role', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select role::text k, count(*) n from profiles where role <> 'admin' group by 1) x
    ),
    'users_by_governorate', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(governorate, '?') k, count(*) n from profiles where role <> 'admin' group by 1 order by 2 desc limit 12) x
    ),
    'verified', (select count(*) from profiles where verification = 'verified'),
    'pending_verification', (select count(*) from profiles where verification = 'pending'),
    'jobs_new',    (select count(*) from jobs where created_at >= since),
    'jobs_by_status', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select status::text k, count(*) n from jobs group by 1) x
    ),
    'jobs_by_comp', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select compensation k, count(*) n from jobs where created_at >= since group by 1) x
    ),
    'jobs_by_niche', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select coalesce(niche, '?') k, count(*) n from jobs where created_at >= since group by 1 order by 2 desc limit 10) x
    ),
    'jobs_by_governorate', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select governorate k, count(*) n from jobs where created_at >= since group by 1 order by 2 desc limit 10) x
    ),
    'offers_new',   (select count(*) from offers where created_at >= since),
    'offers_accepted', (select count(*) from offers where created_at >= since and status = 'accepted'),
    'deals_new',    (select count(*) from deals where created_at >= since),
    'deals_by_status', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select status::text k, count(*) n from deals group by 1) x
    ),
    'messages_new', (select count(*) from messages where created_at >= since),
    'payments_confirmed', (select count(*) from payments where status = 'confirmed' and confirmed_at >= since),
    'payments_by_currency', (
      select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (
        select coalesce(j.currency, 'EGP') k, sum(pay.amount) n
        from payments pay join deals d on d.id = pay.deal_id join jobs j on j.id = d.job_id
        where pay.status = 'confirmed' and pay.confirmed_at >= since group by 1
      ) x
    ),
    'reviews_new', (select count(*) from reviews where created_at >= since),
    'rating_avg',  (select round(avg(rating)::numeric, 1) from reviews),
    'reports_new', (select count(*) from reports where created_at >= since)
  ) into result;

  return result;
end;
$$;

revoke all on function admin_analytics(int) from public, anon;
grant execute on function admin_analytics(int) to authenticated;
