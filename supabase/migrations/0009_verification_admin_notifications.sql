-- ID verification, admin tools, notifications, invites and safe job deletion. Safe to rerun.

-- ───────── Private bucket for ID cards ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ids', 'ids', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "ids upload own folder" on storage.objects;
create policy "ids upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'ids' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "ids read owner or admin" on storage.objects;
create policy "ids read owner or admin" on storage.objects for select to authenticated
  using (bucket_id = 'ids' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- A user may ask for verification (none/rejected → pending); everything else stays admin-only.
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
  return new;
end;
$$;

-- ───────── Jobs: a job that already has a deal can be closed, never deleted ─────────
create or replace function protect_job_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from deals where job_id = old.id) and auth.uid() is not null then
    raise exception 'job has deals; close it instead';
  end if;
  return old;
end;
$$;
drop trigger if exists jobs_protect_delete on jobs;
create trigger jobs_protect_delete before delete on jobs for each row execute function protect_job_delete();

-- ───────── Notifications (written by triggers only) ─────────
create or replace function notify(target uuid, kind text, data jsonb) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, payload)
  select target, kind, data where target is not null and target is distinct from auth.uid();
$$;

create or replace function on_offer_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare job_owner uuid; job_title text;
begin
  select client_id, title into job_owner, job_title from jobs where id = new.job_id;
  if tg_op = 'INSERT' then
    perform notify(job_owner, 'new_offer', jsonb_build_object('job_id', new.job_id, 'title', job_title, 'total', new.total));
  elsif new.status is distinct from old.status then
    if new.status in ('accepted', 'rejected', 'countered') then
      perform notify(new.applicant_id, 'offer_' || new.status, jsonb_build_object('job_id', new.job_id, 'title', job_title));
    elsif new.status = 'pending' then
      perform notify(job_owner, 'offer_updated', jsonb_build_object('job_id', new.job_id, 'title', job_title, 'total', new.total));
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists offers_notify on offers;
create trigger offers_notify after insert or update on offers for each row execute function on_offer_change();

create or replace function on_deal_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform notify(new.provider_id, 'deal_created', jsonb_build_object('deal_id', new.id));
  elsif new.status is distinct from old.status then
    perform notify(new.client_id, 'deal_status', jsonb_build_object('deal_id', new.id, 'status', new.status));
    perform notify(new.provider_id, 'deal_status', jsonb_build_object('deal_id', new.id, 'status', new.status));
  end if;
  return new;
end;
$$;
drop trigger if exists deals_notify on deals;
create trigger deals_notify after insert or update on deals for each row execute function on_deal_change();

create or replace function on_payment_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare d deals;
begin
  select * into d from deals where id = new.deal_id;
  if tg_op = 'INSERT' then
    perform notify(d.provider_id, 'payment_logged', jsonb_build_object('deal_id', d.id, 'amount', new.amount));
  elsif new.status is distinct from old.status then
    perform notify(d.client_id, 'payment_' || new.status, jsonb_build_object('deal_id', d.id, 'amount', new.amount));
  end if;
  return new;
end;
$$;
drop trigger if exists payments_notify on payments;
create trigger payments_notify after insert or update on payments for each row execute function on_payment_change();

-- One unread "new messages" notice per conversation, refreshed instead of piling up.
create or replace function on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare o offers; owner uuid; target uuid; deal uuid;
begin
  select * into o from offers where id = new.offer_id;
  select client_id into owner from jobs where id = o.job_id;
  target := case when new.sender_id = o.applicant_id then owner else o.applicant_id end;
  select id into deal from deals where offer_id = o.id;
  update notifications set created_at = now()
    where user_id = target and type = 'message' and read_at is null and payload ->> 'offer_id' = o.id::text;
  if not found then
    perform notify(target, 'message', jsonb_build_object('offer_id', o.id, 'job_id', o.job_id, 'deal_id', deal));
  end if;
  return new;
end;
$$;
drop trigger if exists messages_notify on messages;
create trigger messages_notify after insert on messages for each row execute function on_message();

create or replace function on_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify(new.invitee_id, 'invite', jsonb_build_object('job_id', new.job_id,
    'title', (select title from jobs where id = new.job_id)));
  return new;
end;
$$;
drop trigger if exists invites_notify on job_invites;
create trigger invites_notify after insert on job_invites for each row execute function on_invite();

create or replace function on_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify(new.reviewee_id, 'review', jsonb_build_object('rating', new.rating));
  return new;
end;
$$;
drop trigger if exists reviews_notify on reviews;
create trigger reviews_notify after insert on reviews for each row execute function on_review();

-- Admins can send a notice directly (e.g. verification result).
drop policy if exists "notifications admin insert" on notifications;
create policy "notifications admin insert" on notifications for insert with check (is_admin());

do $$ begin
  alter publication supabase_realtime add table notifications;
exception when duplicate_object then null; end $$;
