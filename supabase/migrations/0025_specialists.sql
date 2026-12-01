-- New specialties (script writers, copywriters, video editors, voice-over, designers): account types,
-- the matching job needs, a skills list on profiles, and chat offers open to every specialty. Safe to rerun.

alter type user_role add value if not exists 'scriptwriter';
alter type user_role add value if not exists 'copywriter';
alter type user_role add value if not exists 'editor';
alter type user_role add value if not exists 'voiceover';
alter type user_role add value if not exists 'designer';

alter type job_need add value if not exists 'scriptwriter';
alter type job_need add value if not exists 'copywriter';
alter type job_need add value if not exists 'editor';
alter type job_need add value if not exists 'voiceover';
alter type job_need add value if not exists 'designer';

alter table profiles add column if not exists skills text[] not null default '{}';

-- Sends an offer in a chat. Offers are between a client and a provider; a new offer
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
  if my_role = 'client' and other_role::text in ('creator', 'photographer', 'scriptwriter', 'copywriter', 'editor', 'voiceover', 'designer') then
    v_client := me; v_provider := other;
  elsif other_role = 'client' and my_role::text in ('creator', 'photographer', 'scriptwriter', 'copywriter', 'editor', 'voiceover', 'designer') then
    v_client := other; v_provider := me;
  else
    raise exception 'offers are between a client and a provider';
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

