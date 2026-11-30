-- Blue "trusted" badge, separate from ID verification: given by an admin to accounts with professional
-- work and good reviews, or requested by an ID-verified account. Safe to rerun.

alter table profiles add column if not exists trusted text not null default 'none';
alter table profiles drop constraint if exists trusted_known;
alter table profiles add constraint trusted_known check (trusted in ('none', 'pending', 'approved', 'rejected'));
alter table profiles add column if not exists trust_note text;
alter table profiles drop constraint if exists trust_note_length;
alter table profiles add constraint trust_note_length check (length(trust_note) <= 500);
alter table profiles add column if not exists trusted_at timestamptz;

-- Same as 0009, plus: people may only ask for the blue badge (once ID-verified); admins decide.
create or replace function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if new.role is distinct from old.role or new.is_banned is distinct from old.is_banned then
    raise exception 'not allowed to change role or ban status';
  end if;
  if new.verification is distinct from old.verification
     and not (old.verification in ('none', 'rejected') and new.verification = 'pending') then
    raise exception 'not allowed to change verification';
  end if;
  if new.trusted is distinct from old.trusted
     and not (old.trusted in ('none', 'rejected') and new.trusted = 'pending' and new.verification = 'verified') then
    raise exception 'not allowed to change trusted badge';
  end if;
  if new.trusted_at is distinct from old.trusted_at then
    raise exception 'not allowed to change trusted badge';
  end if;
  return new;
end;
$$;

-- A request tells the admins; a decision tells the person.
create or replace function on_trust_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.trusted is not distinct from old.trusted then return new; end if;
  if new.trusted = 'pending' then
    insert into notifications (user_id, type, payload)
    select id, 'trusted_request', jsonb_build_object('profile_id', new.id) from profiles where role = 'admin';
  elsif new.trusted in ('approved', 'rejected') then
    perform notify(new.id, 'trusted_' || new.trusted, '{}'::jsonb);
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_trust_notify on profiles;
create trigger profiles_trust_notify after update of trusted on profiles
for each row execute function on_trust_change();
