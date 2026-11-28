-- Children managed by guardians: photo, birth certificate for verification, and admin-only "verified". Safe to rerun.

alter table children add column if not exists avatar_url text;
alter table children add column if not exists birth_cert_path text;
alter table children add column if not exists bio text;

alter table children drop constraint if exists child_avatar_https;
alter table children add constraint child_avatar_https check (avatar_url is null or avatar_url ~* '^https://');

-- Only admins verify a child; a guardian changing the certificate resets verification.
create or replace function protect_child_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.verified := false;
  elsif new.verified is distinct from old.verified then
    raise exception 'only admins verify children';
  elsif new.birth_cert_path is distinct from old.birth_cert_path then
    new.verified := false;
  end if;
  return new;
end;
$$;
drop trigger if exists children_protect on children;
create trigger children_protect before insert or update on children for each row execute function protect_child_fields();

-- Admins can verify children.
drop policy if exists "children admin update" on children;
create policy "children admin update" on children for update using (is_admin());

-- A child with deals or offers keeps its history: guardians can't delete it then.
create or replace function protect_child_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (select 1 from offers where child_id = old.id and status = 'accepted') then
    raise exception 'child has deals';
  end if;
  return old;
end;
$$;
drop trigger if exists children_protect_delete on children;
create trigger children_protect_delete before delete on children for each row execute function protect_child_delete();
