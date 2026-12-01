-- Once a day: remind people whose profile is still missing the basics (photo, bio or place),
-- starting a day after sign-up, at most every 3 days and 3 times in all. Safe to rerun.

create or replace function remind_incomplete_profiles() returns int
language plpgsql security definer set search_path = public as $$
declare
  sent int;
begin
  insert into notifications (user_id, type)
  select p.id, 'profile_incomplete'
  from profiles p
  where p.role <> 'admin'
    and not p.is_banned
    and p.created_at < now() - interval '1 day'
    and (p.avatar_url is null or p.bio is null or p.governorate is null)
    and not exists (select 1 from notifications n where n.user_id = p.id and n.type = 'profile_incomplete' and n.created_at > now() - interval '3 days')
    and (select count(*) from notifications n where n.user_id = p.id and n.type = 'profile_incomplete') < 3;
  get diagnostics sent = row_count;
  return sent;
end;
$$;

revoke all on function remind_incomplete_profiles() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.unschedule('remind-incomplete-profiles') where exists (select 1 from cron.job where jobname = 'remind-incomplete-profiles');
-- 10:00 Cairo time (08:00 UTC).
select cron.schedule('remind-incomplete-profiles', '0 8 * * *', 'select remind_incomplete_profiles()');
