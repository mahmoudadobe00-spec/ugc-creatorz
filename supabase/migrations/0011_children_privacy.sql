-- Children: photos move to a private bucket, and any identity change needs re-verification. Safe to rerun.

-- Private bucket for children's photos. Path: child-media/<guardian id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('child-media', 'child-media', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create or replace function is_verified_client() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'client' and verification = 'verified' and not is_banned);
$$;

drop policy if exists "child media upload by guardian" on storage.objects;
create policy "child media upload by guardian" on storage.objects for insert to authenticated
  with check (bucket_id = 'child-media' and (storage.foldername(name))[1] = auth.uid()::text
              and exists (select 1 from profiles where id = auth.uid() and role = 'guardian'));

-- The guardian and admins see their files; verified clients see only photos of children that exist now
-- (never old, replaced or deleted photos, and no listing of the folder).
drop policy if exists "child media read" on storage.objects;
create policy "child media read" on storage.objects for select to authenticated
  using (bucket_id = 'child-media'
         and ((storage.foldername(name))[1] = auth.uid()::text
              or is_admin()
              or (is_verified_client() and exists (select 1 from public.children c where c.avatar_url = storage.objects.name))));

drop policy if exists "child media delete by guardian" on storage.objects;
create policy "child media delete by guardian" on storage.objects for delete to authenticated
  using (bucket_id = 'child-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- avatar_url now holds a private storage path inside the guardian's own folder (never a public link).
alter table children drop constraint if exists child_avatar_https;
alter table children drop constraint if exists child_avatar_private_path;
update children set avatar_url = null where avatar_url is not null and avatar_url !~ '^[0-9a-f-]{36}/';
alter table children add constraint child_avatar_private_path
  check (avatar_url is null or avatar_url ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$');

-- Re-verify when anything that identifies the child changes.
create or replace function protect_child_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if new.avatar_url is not null and new.avatar_url not like new.guardian_id::text || '/%' then
    raise exception 'child photo must be in the guardian folder';
  end if;
  if tg_op = 'INSERT' then
    new.verified := false;
  elsif new.verified is distinct from old.verified then
    raise exception 'only admins verify children';
  elsif (new.birth_cert_path, new.display_name, new.birth_year, new.gender, new.avatar_url)
        is distinct from (old.birth_cert_path, old.display_name, old.birth_year, old.gender, old.avatar_url) then
    new.verified := false;
  end if;
  return new;
end;
$$;
