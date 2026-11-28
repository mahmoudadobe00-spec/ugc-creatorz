-- Save the phone number given at sign-up into the private profile data. Safe to rerun.

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r user_role;
  p text;
begin
  r := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'client')::user_role;
  if r = 'admin' then
    r := 'client';
  end if;

  -- Only a valid Egyptian mobile number is kept.
  p := new.raw_user_meta_data ->> 'phone';
  if p is not null and p !~ '^01[0125][0-9]{8}$' then
    p := null;
  end if;

  insert into profiles (id, role, full_name)
  values (new.id, r, coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'مستخدم جديد'));

  insert into profile_private (id, phone) values (new.id, p);
  return new;
end;
$$;
