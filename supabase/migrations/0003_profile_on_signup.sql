-- Create the profile row as soon as an account is created,
-- using the role and name sent with sign-up. Admin can never be self-assigned.

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r user_role;
begin
  r := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'client')::user_role;
  if r = 'admin' then
    r := 'client';
  end if;

  insert into profiles (id, role, full_name)
  values (new.id, r, coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'مستخدم جديد'));

  insert into profile_private (id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- ───────── Policy fixes ─────────

-- A child's work samples follow the same visibility as the child (guardian, admin, verified client).
alter policy "portfolio readable" on portfolio_items
  using (child_id is null or exists (select 1 from children c where c.id = child_id));

-- Only the guardian can attach samples to their own child.
alter policy "portfolio owner" on portfolio_items
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid()
    and (child_id is null or exists (select 1 from children c where c.id = child_id and c.guardian_id = auth.uid())));

-- Offers only on open jobs (or jobs you were invited to), never on your own job.
alter policy "offers applicant insert" on offers with check (
  applicant_id = auth.uid() and status = 'pending'
  and (child_id is null or exists (select 1 from children c where c.id = child_id and c.guardian_id = auth.uid()))
  and exists (
    select 1 from jobs j
    where j.id = job_id and j.client_id <> auth.uid()
      and (j.status = 'open' or exists (select 1 from job_invites i where i.job_id = j.id and i.invitee_id = auth.uid()))
  )
);

-- Payments can only be logged on a live deal.
-- TODO (payments phase): set receipt_hash in a trigger from the stored receipt object, not from the client.
alter policy "payments client logs" on payments with check (
  created_by = auth.uid() and status = 'pending' and confirmed_at is null
  and exists (select 1 from deals d where d.id = deal_id and d.client_id = auth.uid()
              and d.status not in ('cancelled', 'completed'))
);
