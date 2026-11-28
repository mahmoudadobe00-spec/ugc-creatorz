-- Hardening: who may change what on offers, deals and payments.
-- Admins and server/dashboard contexts (auth.uid() is null) bypass these guards.

-- ───────── Offers ─────────
alter policy "offers applicant insert" on offers with check (
  applicant_id = auth.uid() and status = 'pending'
  and (child_id is null or exists (select 1 from children c where c.id = child_id and c.guardian_id = auth.uid()))
);

create function guard_offer_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_owner boolean;
begin
  if auth.uid() is null or is_admin() then return new; end if;

  if new.job_id is distinct from old.job_id
     or new.applicant_id is distinct from old.applicant_id
     or new.child_id is distinct from old.child_id then
    raise exception 'offer ownership cannot change';
  end if;

  select j.client_id = auth.uid() into is_owner from jobs j where j.id = old.job_id;

  if is_owner then
    -- The client only decides on a pending offer: accept, reject, or ask for changes.
    if old.status <> 'pending' or new.status not in ('accepted', 'rejected', 'countered')
       or (new.base_price, new.transport_fee, new.travel_fee, new.usage_fee, new.deposit_percent,
           new.delivery_date, new.free_revisions, new.message)
          is distinct from
          (old.base_price, old.transport_fee, old.travel_fee, old.usage_fee, old.deposit_percent,
           old.delivery_date, old.free_revisions, old.message) then
      raise exception 'client may only accept, reject or counter a pending offer';
    end if;
  elsif old.applicant_id = auth.uid() then
    -- The applicant edits an open offer and resubmits it, or withdraws it.
    if old.status not in ('pending', 'countered') or new.status not in ('pending', 'withdrawn') then
      raise exception 'applicant may only edit, resubmit or withdraw an open offer';
    end if;
  else
    raise exception 'not allowed';
  end if;

  return new;
end;
$$;

create trigger offers_guard before update on offers
for each row execute function guard_offer_update();

-- ───────── Deals ─────────
alter policy "deals client creates" on deals with check (
  client_id = auth.uid() and status = 'agreed' and platform_fee = 0 and exists (
    select 1 from offers o join jobs j on j.id = o.job_id
    where o.id = offer_id and o.job_id = deals.job_id and o.status = 'accepted'
      and j.client_id = auth.uid() and o.applicant_id = provider_id and o.total = agreed_total
  )
);

alter policy "deals parties update" on deals
  using (client_id = auth.uid() or provider_id = auth.uid())
  with check (client_id = auth.uid() or provider_id = auth.uid());

create function guard_deal_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;

  if (new.offer_id, new.job_id, new.client_id, new.provider_id, new.agreed_total, new.platform_fee, new.created_at)
     is distinct from
     (old.offer_id, old.job_id, old.client_id, old.provider_id, old.agreed_total, old.platform_fee, old.created_at) then
    raise exception 'only the deal status can change';
  end if;

  if new.status = old.status then return new; end if;

  if old.status in ('completed', 'cancelled') then
    raise exception 'deal is closed';
  end if;

  if new.status = 'disputed' then
    return new;  -- either side may open a dispute
  elsif auth.uid() = old.provider_id and (
       (old.status = 'agreed' and new.status = 'in_progress')
    or (old.status in ('in_progress', 'revisions') and new.status = 'delivered')
    or (old.status in ('agreed', 'in_progress') and new.status = 'cancelled')) then
    return new;
  elsif auth.uid() = old.client_id and (
       (old.status = 'delivered' and new.status in ('revisions', 'completed'))
    or (old.status in ('agreed', 'in_progress') and new.status = 'cancelled')) then
    return new;
  end if;

  raise exception 'status change % -> % not allowed', old.status, new.status;
end;
$$;

create trigger deals_guard before update on deals
for each row execute function guard_deal_update();

-- Private contact data is only shared through a live (not cancelled) deal.
create or replace function has_deal_with(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from deals
    where status <> 'cancelled'
      and ((client_id = auth.uid() and provider_id = other)
        or (provider_id = auth.uid() and client_id = other))
  );
$$;

-- ───────── Payments ─────────
alter policy "payments client logs" on payments with check (
  created_by = auth.uid() and status = 'pending' and confirmed_at is null
  and exists (select 1 from deals d where d.id = deal_id and d.client_id = auth.uid())
);

alter policy "payments provider confirms" on payments
  using (exists (select 1 from deals d where d.id = deal_id and d.provider_id = auth.uid()))
  with check (exists (select 1 from deals d where d.id = deal_id and d.provider_id = auth.uid()));

create function guard_payment_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;

  if (new.deal_id, new.kind, new.amount, new.method, new.receipt_path, new.receipt_hash, new.created_by, new.created_at)
     is distinct from
     (old.deal_id, old.kind, old.amount, old.method, old.receipt_path, old.receipt_hash, old.created_by, old.created_at) then
    raise exception 'only the confirmation can change';
  end if;

  if old.status <> 'pending' or new.status not in ('confirmed', 'not_received') then
    raise exception 'a payment can be answered once, from pending';
  end if;

  new.confirmed_at := case when new.status = 'confirmed' then now() else null end;
  return new;
end;
$$;

create trigger payments_guard before update on payments
for each row execute function guard_payment_update();
