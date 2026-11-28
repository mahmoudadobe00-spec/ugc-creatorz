-- UGC Creatorz: initial schema (Supabase / Postgres)
-- Payments happen outside the platform; the platform only records them and the receiver's confirmation.

-- ───────── Enums ─────────
create type user_role        as enum ('client', 'creator', 'photographer', 'guardian', 'admin');
create type verification     as enum ('none', 'pending', 'verified', 'rejected');
create type gender           as enum ('male', 'female');
create type transport_policy as enum ('included', 'separate', 'client');
create type job_need         as enum ('creator', 'photographer', 'both');
create type job_status       as enum ('open', 'closed', 'cancelled');
create type product_delivery as enum ('shipped', 'by_hand', 'at_client');
create type shoot_location   as enum ('creator_home', 'client_place', 'studio', 'outdoor');
create type usage_rights     as enum ('organic', 'paid_ads');
create type offer_status     as enum ('pending', 'accepted', 'rejected', 'countered', 'withdrawn');
create type deal_status      as enum ('agreed', 'in_progress', 'delivered', 'revisions', 'completed', 'cancelled', 'disputed');
create type payment_kind     as enum ('deposit', 'balance', 'full');
create type payment_status   as enum ('pending', 'confirmed', 'not_received');
create type report_status    as enum ('open', 'resolved');

-- ───────── Profiles ─────────
create table profiles (
  id                  uuid primary key references auth.users on delete cascade,
  role                user_role not null,
  full_name           text not null,
  avatar_url          text,
  bio                 text,
  governorate         text,
  area                text,
  verification        verification not null default 'none',
  is_banned           boolean not null default false,
  -- travel & transport (creators / photographers)
  accepts_travel      boolean not null default false,
  travel_governorates text[] not null default '{}',
  travel_fee          numeric(10,2),
  transport           transport_policy,
  free_revisions      int not null default 1,
  -- client
  brand_name          text,
  industry            text,
  social_links        text[] not null default '{}',
  created_at          timestamptz not null default now()
);

-- Private data: visible to the owner, admins, and the other side of an accepted deal only.
create table profile_private (
  id              uuid primary key references profiles on delete cascade,
  phone           text,
  payout_method   text,          -- e.g. Vodafone Cash, InstaPay
  payout_number   text,
  payout_name     text,          -- must match the ID name
  id_document_path text          -- storage path of the uploaded ID
);

create table creator_details (
  profile_id      uuid primary key references profiles on delete cascade,
  birth_year      int,
  gender          gender,
  dialects        text[] not null default '{}',
  niches          text[] not null default '{}',
  content_types   text[] not null default '{}',
  look_tags       text[] not null default '{}',  -- chosen by the creator themself
  self_shoots     boolean not null default true,
  device          text,
  intro_video_url text
);

create table photographer_details (
  profile_id       uuid primary key references profiles on delete cascade,
  years_experience int,
  equipment        text,
  services         text[] not null default '{}',
  has_studio       boolean not null default false
);

-- Children are managed by a guardian account; no child has a login.
create table children (
  id           uuid primary key default gen_random_uuid(),
  guardian_id  uuid not null references profiles on delete cascade,
  display_name text not null,                 -- first name only
  birth_year   int not null,
  gender       gender,
  look_tags    text[] not null default '{}',
  verified     boolean not null default false, -- birth certificate checked by admin
  created_at   timestamptz not null default now()
);

-- Work samples are links (YouTube, TikTok, Instagram, Drive) — no video uploads.
create table portfolio_items (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references profiles on delete cascade,
  child_id   uuid references children on delete cascade,
  url        text not null,
  title      text,
  created_at timestamptz not null default now()
);

-- ───────── Jobs, offers, deals ─────────
create table jobs (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references profiles on delete cascade,
  title            text not null,
  need             job_need not null,
  product          text not null,
  product_delivery product_delivery,
  product_returned boolean,
  deliverables     text not null,
  script_by_client boolean not null default true,
  age_min          int,
  age_max          int,
  gender           gender,
  dialect          text,
  niche            text,
  wants_children   boolean not null default false,
  location         shoot_location not null,
  governorate      text not null,
  area             text,
  transport_by     transport_policy,
  budget_min       numeric(10,2) not null,
  budget_max       numeric(10,2) not null,
  deadline         date not null,
  usage            usage_rights not null default 'organic',
  usage_months     int,
  raw_files        boolean not null default false,
  notes            text,
  status           job_status not null default 'open',
  created_at       timestamptz not null default now(),
  check (budget_max >= budget_min)
);

create table job_invites (
  job_id     uuid references jobs on delete cascade,
  invitee_id uuid references profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, invitee_id)
);

create table offers (
  id              uuid primary key default gen_random_uuid(),
  job_id          uuid not null references jobs on delete cascade,
  applicant_id    uuid not null references profiles on delete cascade,
  child_id        uuid references children on delete set null,
  base_price      numeric(10,2) not null,
  transport_fee   numeric(10,2) not null default 0,
  travel_fee      numeric(10,2) not null default 0,
  usage_fee       numeric(10,2) not null default 0,
  total           numeric(10,2) generated always as (base_price + transport_fee + travel_fee + usage_fee) stored,
  deposit_percent int not null default 0 check (deposit_percent between 0 and 100),
  delivery_date   date not null,
  free_revisions  int not null default 1,
  message         text,
  status          offer_status not null default 'pending',
  created_at      timestamptz not null default now(),
  unique nulls not distinct (job_id, applicant_id, child_id)
);

create table deals (
  id           uuid primary key default gen_random_uuid(),
  offer_id     uuid not null unique references offers on delete cascade,
  job_id       uuid not null references jobs on delete cascade,
  client_id    uuid not null references profiles,
  provider_id  uuid not null references profiles,
  agreed_total numeric(10,2) not null,
  platform_fee numeric(10,2) not null default 0,  -- kept at 0 until monetization is decided
  status       deal_status not null default 'agreed',
  created_at   timestamptz not null default now()
);

-- ───────── Chat (one thread per offer) ─────────
create table messages (
  id              uuid primary key default gen_random_uuid(),
  offer_id        uuid not null references offers on delete cascade,
  sender_id       uuid not null references profiles,
  body            text,
  attachment_path text,
  created_at      timestamptz not null default now()
);

-- ───────── Payment log (no money passes through the platform) ─────────
create table payments (
  id           uuid primary key default gen_random_uuid(),
  deal_id      uuid not null references deals on delete cascade,
  kind         payment_kind not null,
  amount       numeric(10,2) not null check (amount > 0),
  method       text not null,
  receipt_path text not null,
  receipt_hash text not null unique,   -- the same receipt image can never be reused
  status       payment_status not null default 'pending',
  created_by   uuid not null references profiles,
  confirmed_at timestamptz,
  created_at   timestamptz not null default now()
);

-- ───────── Trust ─────────
create table reviews (
  id          uuid primary key default gen_random_uuid(),
  deal_id     uuid not null references deals on delete cascade,
  reviewer_id uuid not null references profiles,
  reviewee_id uuid not null references profiles,
  rating      int not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  unique (deal_id, reviewer_id)
);

create table reports (
  id            uuid primary key default gen_random_uuid(),
  deal_id       uuid references deals on delete set null,
  reporter_id   uuid not null references profiles,
  reported_id   uuid not null references profiles,
  reason        text not null,
  details       text,
  evidence_path text,
  status        report_status not null default 'open',
  admin_note    text,
  created_at    timestamptz not null default now()
);

create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles on delete cascade,
  type       text not null,
  payload    jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── Helpers ─────────
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- True when the current user and `other` share an accepted deal.
create function has_deal_with(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from deals
    where (client_id = auth.uid() and provider_id = other)
       or (provider_id = auth.uid() and client_id = other)
  );
$$;

-- Hide phone numbers and links in chat until the offer is accepted.
create function mask_contact_info() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select status from offers where id = new.offer_id) <> 'accepted' and new.body is not null then
    new.body := regexp_replace(new.body, '(\+?\d[\d\s\-]{7,}\d)', '[رقم مخفي]', 'g');
    new.body := regexp_replace(new.body, '(https?://\S+|www\.\S+|@\w{3,})', '[لينك مخفي]', 'gi');
  end if;
  return new;
end;
$$;

create trigger messages_mask before insert on messages
for each row execute function mask_contact_info();

-- Only admins (or the dashboard / server, where auth.uid() is null) may change role, verification or ban status.
create function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() and (
       new.role is distinct from old.role
    or new.verification is distinct from old.verification
    or new.is_banned is distinct from old.is_banned
  ) then
    raise exception 'not allowed to change role, verification or ban status';
  end if;
  return new;
end;
$$;

create trigger profiles_protect before update on profiles
for each row execute function protect_profile_fields();

-- ───────── Row Level Security ─────────
alter table profiles             enable row level security;
alter table profile_private      enable row level security;
alter table creator_details      enable row level security;
alter table photographer_details enable row level security;
alter table children             enable row level security;
alter table portfolio_items      enable row level security;
alter table jobs                 enable row level security;
alter table job_invites          enable row level security;
alter table offers               enable row level security;
alter table deals                enable row level security;
alter table messages             enable row level security;
alter table payments             enable row level security;
alter table reviews              enable row level security;
alter table reports              enable row level security;
alter table notifications        enable row level security;

-- Public profile data
create policy "profiles readable"   on profiles for select using (not is_banned or id = auth.uid() or is_admin());
create policy "profiles self insert" on profiles for insert with check (id = auth.uid() and role <> 'admin' and verification = 'none' and not is_banned);
create policy "profiles self update" on profiles for update using (id = auth.uid() or is_admin());

create policy "private owner/deal/admin" on profile_private for select
  using (id = auth.uid() or has_deal_with(id) or is_admin());
create policy "private owner write" on profile_private for all
  using (id = auth.uid()) with check (id = auth.uid());

create policy "creator details readable" on creator_details for select using (true);
create policy "creator details owner"    on creator_details for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "photographer details readable" on photographer_details for select using (true);
create policy "photographer details owner"    on photographer_details for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Children: only verified clients (and the guardian / admins) can see them
create policy "children visible to verified clients" on children for select using (
  guardian_id = auth.uid() or is_admin()
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'client' and p.verification = 'verified')
);
create policy "children guardian write" on children for all using (guardian_id = auth.uid()) with check (guardian_id = auth.uid());

create policy "portfolio readable" on portfolio_items for select using (true);
create policy "portfolio owner"    on portfolio_items for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Jobs
create policy "jobs readable"      on jobs for select using (status = 'open' or client_id = auth.uid() or is_admin());
create policy "jobs client write"  on jobs for all using (client_id = auth.uid()) with check (client_id = auth.uid());

create policy "invites visible" on job_invites for select using (
  invitee_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.client_id = auth.uid())
);
create policy "invites by job owner" on job_invites for insert with check (
  exists (select 1 from jobs j where j.id = job_id and j.client_id = auth.uid())
);

-- Offers: the applicant and the job owner
create policy "offers visible" on offers for select using (
  applicant_id = auth.uid() or is_admin()
  or exists (select 1 from jobs j where j.id = job_id and j.client_id = auth.uid())
);
create policy "offers applicant insert" on offers for insert with check (applicant_id = auth.uid());
create policy "offers update by either side" on offers for update using (
  applicant_id = auth.uid()
  or exists (select 1 from jobs j where j.id = job_id and j.client_id = auth.uid())
);

-- Deals
create policy "deals parties" on deals for select using (client_id = auth.uid() or provider_id = auth.uid() or is_admin());
create policy "deals client creates" on deals for insert with check (
  client_id = auth.uid() and exists (
    select 1 from offers o join jobs j on j.id = o.job_id
    where o.id = offer_id and o.job_id = deals.job_id
      and j.client_id = auth.uid() and o.applicant_id = provider_id
  )
);
create policy "deals parties update" on deals for update using (client_id = auth.uid() or provider_id = auth.uid());

-- Messages: the two sides of the offer
create policy "messages parties" on messages for select using (
  is_admin() or exists (
    select 1 from offers o join jobs j on j.id = o.job_id
    where o.id = offer_id and (o.applicant_id = auth.uid() or j.client_id = auth.uid())
  )
);
create policy "messages send" on messages for insert with check (
  sender_id = auth.uid() and exists (
    select 1 from offers o join jobs j on j.id = o.job_id
    where o.id = offer_id and (o.applicant_id = auth.uid() or j.client_id = auth.uid())
  )
);

-- Payments: the client logs, the provider confirms
create policy "payments parties" on payments for select using (
  is_admin() or exists (select 1 from deals d where d.id = deal_id and (d.client_id = auth.uid() or d.provider_id = auth.uid()))
);
create policy "payments client logs" on payments for insert with check (
  created_by = auth.uid() and exists (select 1 from deals d where d.id = deal_id and d.client_id = auth.uid())
);
create policy "payments provider confirms" on payments for update using (
  exists (select 1 from deals d where d.id = deal_id and d.provider_id = auth.uid())
);

-- Reviews only after a completed deal
create policy "reviews readable" on reviews for select using (true);
create policy "reviews after completion" on reviews for insert with check (
  reviewer_id = auth.uid() and exists (
    select 1 from deals d where d.id = deal_id and d.status = 'completed'
      and ((d.client_id = auth.uid() and d.provider_id = reviewee_id)
        or (d.provider_id = auth.uid() and d.client_id = reviewee_id))
  )
);

create policy "reports own or admin" on reports for select using (reporter_id = auth.uid() or is_admin());
create policy "reports create"       on reports for insert with check (reporter_id = auth.uid());
create policy "reports admin update" on reports for update using (is_admin());

create policy "notifications own" on notifications for select using (user_id = auth.uid());
create policy "notifications mark read" on notifications for update using (user_id = auth.uid());

-- API access (rows are still guarded by the policies above)
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Live chat & payment updates
alter publication supabase_realtime add table messages, payments;
