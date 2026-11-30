-- The site has launched: stop sending the launch-phase notice and clear the old ones. Safe to rerun.
drop trigger if exists on_profile_launch_notice on profiles;
drop function if exists notify_launch();
delete from notifications where type = 'launch_notice';
