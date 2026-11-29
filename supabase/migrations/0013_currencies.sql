-- Prices in different currencies. Profiles set the currency of their starting price;
-- a job's currency is used by its offers, deal and payments. Safe to rerun.

alter table profiles add column if not exists price_currency text not null default 'EGP';
alter table jobs add column if not exists currency text not null default 'EGP';

alter table profiles drop constraint if exists price_currency_known;
alter table profiles add constraint price_currency_known
  check (price_currency in ('EGP','USD','EUR','GBP','SAR','AED','KWD','QAR','BHD','OMR','JOD'));
alter table jobs drop constraint if exists job_currency_known;
alter table jobs add constraint job_currency_known
  check (currency in ('EGP','USD','EUR','GBP','SAR','AED','KWD','QAR','BHD','OMR','JOD'));

-- Notifications carry the currency so the amount reads correctly.
create or replace function on_offer_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare job_owner uuid; job_title text; job_cur text;
begin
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

create or replace function on_payment_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare d deals; c text;
begin
  select * into d from deals where id = new.deal_id;
  select currency into c from jobs where id = d.job_id;
  if tg_op = 'INSERT' then
    perform notify(d.provider_id, 'payment_logged', jsonb_build_object('deal_id', d.id, 'amount', new.amount, 'currency', c));
  elsif new.status is distinct from old.status then
    perform notify(d.client_id, 'payment_' || new.status, jsonb_build_object('deal_id', d.id, 'amount', new.amount, 'currency', c));
  end if;
  return new;
end;
$$;
