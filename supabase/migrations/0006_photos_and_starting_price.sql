-- Profile photos (avatar + cover) and a "starts from" price. Safe to run more than once.

alter table profiles add column if not exists cover_url text;
alter table profiles add column if not exists starting_price numeric(10,2);

alter table profiles drop constraint if exists photo_urls_http;
alter table profiles add constraint photo_urls_http
  check ((avatar_url is null or avatar_url ~* '^https://') and (cover_url is null or cover_url ~* '^https://'));

-- Public bucket for profile photos: images only, 2 MB max.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Each user writes only inside their own folder: media/<user id>/...
drop policy if exists "media upload own folder" on storage.objects;
create policy "media upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media update own folder" on storage.objects;
create policy "media update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media delete own folder" on storage.objects;
create policy "media delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Starting prices for the test creators.
update profiles set starting_price = 1500 where id = '10000000-0000-0000-0000-000000000004';
update profiles set starting_price = 900  where id = '10000000-0000-0000-0000-000000000005';
update profiles set starting_price = 2000 where id = '10000000-0000-0000-0000-000000000006';
