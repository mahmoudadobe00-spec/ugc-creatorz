-- Every account gets the launch-phase message as a notification: new ones on sign-up, current ones once now. Safe to rerun.

create or replace function notify_launch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type) values (new.id, 'launch_notice');
  return new;
end;
$$;

drop trigger if exists on_profile_launch_notice on profiles;
create trigger on_profile_launch_notice
after insert on profiles
for each row execute function notify_launch();

insert into notifications (user_id, type)
select p.id, 'launch_notice' from profiles p
where not exists (select 1 from notifications n where n.user_id = p.id and n.type = 'launch_notice');
