-- Deal room: private receipts, server-side receipt fingerprint, and live updates. Safe to rerun.

-- Private bucket for payment receipts (never public).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Path: receipts/<deal id>/<file>. Only the deal's client uploads; both sides (and admins) can view.
create or replace function is_deal_client(deal_folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from deals where id::text = deal_folder and client_id = auth.uid());
$$;
create or replace function is_deal_party(deal_folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from deals where id::text = deal_folder and (client_id = auth.uid() or provider_id = auth.uid()));
$$;

drop policy if exists "receipts upload by deal client" on storage.objects;
create policy "receipts upload by deal client" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and is_deal_client((storage.foldername(name))[1]));

drop policy if exists "receipts read by deal parties" on storage.objects;
create policy "receipts read by deal parties" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (is_deal_party((storage.foldername(name))[1]) or is_admin()));

-- The receipt fingerprint comes from the stored file itself, never from the browser,
-- so the same receipt image can't be logged twice.
create or replace function set_receipt_fingerprint() returns trigger
language plpgsql security definer set search_path = public, storage as $$
declare
  tag text;
begin
  if new.receipt_path not like new.deal_id::text || '/%' then
    raise exception 'receipt must be stored under its deal';
  end if;
  select metadata ->> 'eTag' into tag
  from storage.objects where bucket_id = 'receipts' and name = new.receipt_path;
  if tag is null then
    raise exception 'receipt file not found';
  end if;
  new.receipt_hash := tag;
  return new;
end;
$$;

drop trigger if exists payments_fingerprint on payments;
create trigger payments_fingerprint before insert on payments
for each row execute function set_receipt_fingerprint();

-- Live updates for the deal page (messages and payments are already published).
do $$ begin
  alter publication supabase_realtime add table deals;
exception when duplicate_object then null; end $$;
