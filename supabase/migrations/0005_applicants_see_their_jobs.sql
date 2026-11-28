-- Applicants keep seeing a job they applied to after it closes (for their offers and deals).
-- A security definer helper avoids policy recursion between jobs and offers.

create or replace function applied_to(job uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from offers where job_id = job and applicant_id = auth.uid());
$$;

alter policy "jobs readable" on jobs
  using (status = 'open' or client_id = auth.uid() or is_admin() or applied_to(id));
