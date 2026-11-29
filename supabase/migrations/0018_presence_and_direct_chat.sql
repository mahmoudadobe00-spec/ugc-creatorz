-- Online status / last seen, and direct chats between two people with offers they can negotiate.
-- An accepted offer becomes a normal deal (private job + accepted offer + deal), so payments,
-- reviews and reports work as before. Safe to rerun.

-- --------- Presence ---------
alter table profiles add column if not exists last_seen_at timestamptz;

create or replace function touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update profiles set last_seen_at = now()
  where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '1 minute');
$$;
revoke all on function touch_last_seen() from public, anon;
grant execute on function touch_last_seen() to authenticated;

-- --------- Conversations ---------
create table if not exists conversations (
  id              uuid primary key default gen_random_uuid(),
  user_a          uuid not null references profiles on delete cascade,
  user_b          uuid not null references profiles on delete cascade,
  a_read_at       timestamptz not null default now(),
  b_read_at       timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
alter table conversations enable row level security;
drop policy if exists "conversations parties" on conversations;
create policy "conversations parties" on conversations for select
  using (auth.uid() in (user_a, user_b) or is_admin());

create table if not exists direct_offers (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id       uuid not null references profiles on delete cascade,
  client_id       uuid not null references profiles on delete cascade,
  provider_id     uuid not null references profiles on delete cascade,
  title           text not null check (length(title) between 3 and 120),
  details         text check (length(details) <= 2000),
  price           numeric(10,2) not null check (price > 0),
  currency        text not null default 'EGP'
                  check (currency in ('EGP','USD','EUR','GBP','SAR','AED','KWD','QAR','BHD','OMR','JOD')),
  delivery_date   date not null,
  status          text not null default 'pending'
                  check (status in ('pending', 'accepted', 'declined', 'replaced', 'withdrawn')),
  deal_id         uuid references deals on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists direct_offers_conv_idx on direct_offers (conversation_id);
alter table direct_offers enable row level security;
drop policy if exists "direct offers parties" on direct_offers;
create policy "direct offers parties" on direct_offers for select
  using (auth.uid() in (client_id, provider_id) or is_admin());

create table if not exists conversation_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id       uuid not null references profiles on delete cascade,
  kind            text not null default 'text' check (kind in ('text', 'offer', 'accepted', 'declined')),
  body            text check (length(body) <= 2000),
  offer_id        uuid references direct_offers on delete cascade,
  created_at      timestamptz not null default now(),
  check (kind <> 'text' or body is not null)
);
create index if not exists conversation_messages_conv_idx on conversation_messages (conversation_id, created_at);
alter table conversation_messages enable row level security;
drop policy if exists "conversation messages parties" on conversation_messages;
create policy "conversation messages parties" on conversation_messages for select using (
  is_admin() or exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b))
);
-- People only write plain text themselves; offers and their answers go through the functions below.
drop policy if exists "conversation messages send" on conversation_messages;
create policy "conversation messages send" on conversation_messages for insert with check (
  sender_id = auth.uid() and kind = 'text' and offer_id is null
  and not exists (select 1 from profiles where id = auth.uid() and is_banned)
  and exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b))
);

-- A deal made from a chat points back to it.
alter table jobs add column if not exists direct_conversation_id uuid references conversations on delete set null;

-- Phone numbers and links stay hidden until the two people have a live deal, like offer chats.
create or replace function mask_direct_contact() returns trigger
language plpgsql security definer set search_path = public as $$
declare c conversations; other uuid;
begin
  if new.kind <> 'text' or new.body is null then return new; end if;
  select * into c from conversations where id = new.conversation_id;
  other := case when c.user_a = new.sender_id then c.user_b else c.user_a end;
  if not exists (
    select 1 from deals where status <> 'cancelled'
      and ((client_id = new.sender_id and provider_id = other) or (provider_id = new.sender_id and client_id = other))
  ) then
    new.body := regexp_replace(new.body, '(\+?\d[\d\s\-]{7,}\d)', '[' || U&'\0631\0642\0645 \0645\062E\0641\064A' || ']', 'g');
    new.body := regexp_replace(new.body, '(https?://\S+|www\.\S+|@\w{3,})', '[' || U&'\0644\064A\0646\0643 \0645\062E\0641\064A' || ']', 'gi');
  end if;
  return new;
end;
$$;
drop trigger if exists conversation_messages_mask on conversation_messages;
create trigger conversation_messages_mask before insert on conversation_messages
for each row execute function mask_direct_contact();

-- New message: bump the conversation, mark it read for the sender, and notify the other side
-- (one unread notice per conversation, refreshed instead of piling up).
create or replace function on_conversation_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare c conversations; other uuid;
begin
  select * into c from conversations where id = new.conversation_id;
  other := case when c.user_a = new.sender_id then c.user_b else c.user_a end;
  update conversations set
    last_message_at = new.created_at,
    a_read_at = case when user_a = new.sender_id then new.created_at else a_read_at end,
    b_read_at = case when user_b = new.sender_id then new.created_at else b_read_at end
  where id = c.id;
  update notifications set created_at = now(), payload = jsonb_build_object('conversation_id', c.id, 'kind', new.kind)
    where user_id = other and type = 'dm' and read_at is null and payload ->> 'conversation_id' = c.id::text;
  if not found then
    insert into notifications (user_id, type, payload)
    values (other, 'dm', jsonb_build_object('conversation_id', c.id, 'kind', new.kind));
  end if;
  return new;
end;
$$;
drop trigger if exists conversation_messages_notify on conversation_messages;
create trigger conversation_messages_notify after insert on conversation_messages
for each row execute function on_conversation_message();

-- --------- Functions ---------

-- Opens (or finds) the chat between the signed-in person and another account.
create or replace function start_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  if other = me then raise exception 'cannot message yourself'; end if;
  if exists (select 1 from profiles where id = me and is_banned) then raise exception 'account is banned'; end if;
  if not exists (select 1 from profiles where id = other and role <> 'admin' and not is_banned) then
    raise exception 'account not found';
  end if;
  insert into conversations (user_a, user_b) values (least(me, other), greatest(me, other))
  on conflict (user_a, user_b) do nothing;
  select id into cid from conversations where user_a = least(me, other) and user_b = greatest(me, other);
  return cid;
end;
$$;

-- Marks a conversation (and its notice) as read for the signed-in person.
create or replace function read_conversation(conv uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  update conversations set
    a_read_at = case when user_a = me then now() else a_read_at end,
    b_read_at = case when user_b = me then now() else b_read_at end
  where id = conv and me in (user_a, user_b);
  update notifications set read_at = now()
  where user_id = me and type = 'dm' and read_at is null and payload ->> 'conversation_id' = conv::text;
end;
$$;

-- Sends an offer in a chat. Offers are between a client and a creator or photographer; a new offer
-- (or a counter-offer from the other side) replaces the one still open.
create or replace function send_direct_offer(conv uuid, p_title text, p_details text, p_price numeric, p_currency text, p_delivery date)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); c conversations; other uuid; my_role user_role; other_role user_role;
  v_client uuid; v_provider uuid; oid uuid;
begin
  select * into c from conversations where id = conv and me in (user_a, user_b);
  if not found then raise exception 'conversation not found'; end if;
  if exists (select 1 from profiles where id = me and is_banned) then raise exception 'account is banned'; end if;
  other := case when c.user_a = me then c.user_b else c.user_a end;
  select role into my_role from profiles where id = me;
  select role into other_role from profiles where id = other;
  if my_role = 'client' and other_role in ('creator', 'photographer') then
    v_client := me; v_provider := other;
  elsif other_role = 'client' and my_role in ('creator', 'photographer') then
    v_client := other; v_provider := me;
  else
    raise exception 'offers are between a client and a creator or photographer';
  end if;
  if p_delivery is null or p_delivery < current_date then raise exception 'delivery date must be today or later'; end if;

  update direct_offers set status = 'replaced' where conversation_id = conv and status = 'pending';
  insert into direct_offers (conversation_id, sender_id, client_id, provider_id, title, details, price, currency, delivery_date)
  values (conv, me, v_client, v_provider, trim(p_title), nullif(trim(p_details), ''), p_price, coalesce(p_currency, 'EGP'), p_delivery)
  returning id into oid;
  insert into conversation_messages (conversation_id, sender_id, kind, offer_id) values (conv, me, 'offer', oid);
  return oid;
end;
$$;

-- Answers an open offer: the other side accepts or declines; the sender may withdraw it.
-- Accepting creates the deal and returns its id.
create or replace function respond_direct_offer(p_offer uuid, decision text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); o direct_offers; v_need job_need; v_gov text; v_job uuid; v_offer uuid; v_deal uuid;
begin
  select * into o from direct_offers where id = p_offer for update;
  if not found or me not in (o.client_id, o.provider_id) then raise exception 'offer not found'; end if;
  if o.status <> 'pending' then raise exception 'offer is no longer open'; end if;

  if decision = 'withdraw' then
    if o.sender_id <> me then raise exception 'only the sender can withdraw'; end if;
    update direct_offers set status = 'withdrawn' where id = o.id;
    return null;
  end if;

  if o.sender_id = me then raise exception 'the other side answers this offer'; end if;

  if decision = 'decline' then
    update direct_offers set status = 'declined' where id = o.id;
    insert into conversation_messages (conversation_id, sender_id, kind, offer_id) values (o.conversation_id, me, 'declined', o.id);
    return null;
  elsif decision <> 'accept' then
    raise exception 'unknown decision';
  end if;

  select role::text::job_need into v_need from profiles where id = o.provider_id;
  select coalesce(
    (select governorate from profiles where id = o.provider_id),
    (select governorate from profiles where id = o.client_id),
    U&'\0627\0644\0642\0627\0647\0631\0629'
  ) into v_gov;

  -- The private job and accepted offer behind the deal; they don't show in public listings
  -- and don't send the usual "new offer" notice.
  perform set_config('app.direct_deal', '1', true);
  insert into jobs (client_id, title, need, product, deliverables, location, governorate,
                    budget_min, budget_max, deadline, currency, status, description, direct_conversation_id)
  values (o.client_id, o.title, v_need, o.title, coalesce(o.details, o.title), 'creator_home', v_gov,
          o.price, o.price, o.delivery_date, o.currency, 'closed', o.details, o.conversation_id)
  returning id into v_job;
  insert into offers (job_id, applicant_id, base_price, delivery_date, message, status)
  values (v_job, o.provider_id, o.price, o.delivery_date, o.details, 'accepted')
  returning id into v_offer;
  insert into deals (offer_id, job_id, client_id, provider_id, agreed_total)
  values (v_offer, v_job, o.client_id, o.provider_id, o.price)
  returning id into v_deal;
  perform set_config('app.direct_deal', '0', true);

  update direct_offers set status = 'accepted', deal_id = v_deal where id = o.id;
  insert into conversation_messages (conversation_id, sender_id, kind, offer_id) values (o.conversation_id, me, 'accepted', o.id);
  return v_deal;
end;
$$;

-- Same as 0013, but quiet for the offer created behind a chat deal.
create or replace function on_offer_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare job_owner uuid; job_title text; job_cur text;
begin
  if current_setting('app.direct_deal', true) = '1' then return new; end if;
  select client_id, title, currency into job_owner, job_title, job_cur from jobs where id = new.job_id;
  if tg_op = 'INSERT' then
    perform notify(job_owner, 'new_offer', jsonb_build_object('job_id', new.job_id, 'title', job_title, 'total', new.total, 'currency', job_cur));
  elsif new.status is distinct from old.status then
    if new.status in ('accepted', 'rejected', 'countered') then
      perform notify(new.applicant_id, 'offer_' || new.status, jsonb_build_object('job_id', new.job_id, 'title', job_title));
    elsif new.status = 'pending' then
      perform notify(job_owner, 'offer_updated', jsonb_build_object('job_id', new.job_id, 'title', job_title, 'total', new.total, 'currency', job_cur));
    end if;
  end if;
  return new;
end;
$$;

revoke all on function start_conversation(uuid) from public, anon;
revoke all on function read_conversation(uuid) from public, anon;
revoke all on function send_direct_offer(uuid, text, text, numeric, text, date) from public, anon;
revoke all on function respond_direct_offer(uuid, text) from public, anon;
grant execute on function start_conversation(uuid) to authenticated;
grant execute on function read_conversation(uuid) to authenticated;
grant execute on function send_direct_offer(uuid, text, text, numeric, text, date) to authenticated;
grant execute on function respond_direct_offer(uuid, text) to authenticated;

-- Live updates in the chat.
do $$ begin
  alter publication supabase_realtime add table conversation_messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table direct_offers;
exception when duplicate_object then null; end $$;
