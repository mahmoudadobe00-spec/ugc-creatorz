-- Follow-up to 0018: offer titles and details are masked like chat messages, and banned accounts
-- can't answer offers (nor accept one from a banned account). Safe to rerun.

-- Hides phone numbers and links in a piece of text.
create or replace function mask_contact(t text) returns text
language sql immutable as $$
  select regexp_replace(
    regexp_replace(t, '(\+?\d[\d\s\-]{7,}\d)', '[' || U&'\0631\0642\0645 \0645\062E\0641\064A' || ']', 'g'),
    '(https?://\S+|www\.\S+|@\w{3,})', '[' || U&'\0644\064A\0646\0643 \0645\062E\0641\064A' || ']', 'gi');
$$;

-- True when the two accounts share a deal that isn't cancelled.
create or replace function live_deal_between(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from deals where status <> 'cancelled'
      and ((client_id = x and provider_id = y) or (provider_id = x and client_id = y))
  );
$$;

create or replace function mask_direct_contact() returns trigger
language plpgsql security definer set search_path = public as $$
declare c conversations; other uuid;
begin
  if new.kind <> 'text' or new.body is null then return new; end if;
  select * into c from conversations where id = new.conversation_id;
  other := case when c.user_a = new.sender_id then c.user_b else c.user_a end;
  if not live_deal_between(new.sender_id, other) then new.body := mask_contact(new.body); end if;
  return new;
end;
$$;

create or replace function mask_direct_offer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not live_deal_between(new.client_id, new.provider_id) then
    new.title := mask_contact(new.title);
    new.details := mask_contact(new.details);
  end if;
  return new;
end;
$$;
drop trigger if exists direct_offers_mask on direct_offers;
create trigger direct_offers_mask before insert on direct_offers
for each row execute function mask_direct_offer();

create or replace function respond_direct_offer(p_offer uuid, decision text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); o direct_offers; v_need job_need; v_gov text; v_job uuid; v_offer uuid; v_deal uuid;
begin
  select * into o from direct_offers where id = p_offer for update;
  if not found or me not in (o.client_id, o.provider_id) then raise exception 'offer not found'; end if;
  if exists (select 1 from profiles where id = me and is_banned) then raise exception 'account is banned'; end if;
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

  if exists (select 1 from profiles where id = o.sender_id and is_banned) then raise exception 'account is banned'; end if;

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

revoke all on function live_deal_between(uuid, uuid) from public, anon, authenticated;
