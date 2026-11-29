-- Visitors from Egypt per governorate (Vercel's ISO 3166-2 region code, e.g. C, GZ, ALX). Admin only. Safe to rerun.

create or replace function admin_visits_by_governorate(days int default 30) returns jsonb
language plpgsql security definer set search_path = public stable as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(days, 365)));
  result jsonb;
begin
  if not is_admin() then raise exception 'admins only'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') into result
  from (
    select coalesce(upper(pv.region), '?') k, count(distinct pv.visitor) n
    from page_views pv
    left join profiles p on p.id = pv.user_id
    where pv.created_at >= since and pv.country = 'EG' and coalesce(p.role::text, '') <> 'admin'
    group by 1
  ) x;

  return result;
end;
$$;

revoke all on function admin_visits_by_governorate(int) from public, anon;
grant execute on function admin_visits_by_governorate(int) to authenticated;
