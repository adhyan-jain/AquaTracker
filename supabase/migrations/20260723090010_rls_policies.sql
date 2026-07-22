-- ============================================================
-- users
-- ============================================================
-- Any authenticated user can look up any user row (needed for name
-- lookups in dispatch, job lists, etc). Writes are locked down below.
create policy users_select_all on users
  for select
  to authenticated
  using (true);

-- Direct client inserts only for admin (normal account creation goes
-- through the service-role edge function, which bypasses RLS anyway).
create policy users_insert_admin on users
  for insert
  to authenticated
  with check (current_user_role() = 'admin');

-- Admin can update any row; a user can update their own row. The
-- `users_enforce_self_update` trigger restricts *which* columns a
-- non-admin may actually change on their own row.
create policy users_update_admin_or_self on users
  for update
  to authenticated
  using (current_user_role() = 'admin' or id = auth.uid())
  with check (current_user_role() = 'admin' or id = auth.uid());

-- ============================================================
-- customers
-- ============================================================
create policy customers_office_admin_all on customers
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy customers_technician_select_own_jobs on customers
  for select
  to authenticated
  using (
    exists (
      select 1 from jobs
      where jobs.customer_id = customers.id
        and jobs.technician_id = auth.uid()
    )
  );

-- ============================================================
-- amc_contracts
-- ============================================================
create policy amc_contracts_office_admin_all on amc_contracts
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy amc_contracts_technician_select_own_jobs on amc_contracts
  for select
  to authenticated
  using (
    exists (
      select 1 from jobs
      where jobs.customer_id = amc_contracts.customer_id
        and jobs.technician_id = auth.uid()
    )
  );

-- ============================================================
-- attendance
-- ============================================================
create policy attendance_office_admin_all on attendance
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy attendance_technician_select_own on attendance
  for select
  to authenticated
  using (technician_id = auth.uid());

-- ============================================================
-- routes (metadata only — see location_pings for the actual path)
-- ============================================================
create policy routes_office_admin_all on routes
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy routes_technician_select_own on routes
  for select
  to authenticated
  using (technician_id = auth.uid());

-- ============================================================
-- jobs
-- ============================================================
create policy jobs_office_admin_all on jobs
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy jobs_technician_select_own on jobs
  for select
  to authenticated
  using (technician_id = auth.uid());

-- Column-level restriction on what a technician may actually change is
-- enforced by the jobs_enforce_technician_update trigger, not here.
create policy jobs_technician_update_own on jobs
  for update
  to authenticated
  using (technician_id = auth.uid())
  with check (technician_id = auth.uid());

-- ============================================================
-- job_parts
-- ============================================================
create policy job_parts_office_admin_all on job_parts
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy job_parts_technician_select_own_job on job_parts
  for select
  to authenticated
  using (
    exists (
      select 1 from jobs
      where jobs.id = job_parts.job_id
        and jobs.technician_id = auth.uid()
    )
  );

create policy job_parts_technician_insert_own_job on job_parts
  for insert
  to authenticated
  with check (
    exists (
      select 1 from jobs
      where jobs.id = job_parts.job_id
        and jobs.technician_id = auth.uid()
    )
  );

create policy job_parts_technician_update_own_job on job_parts
  for update
  to authenticated
  using (
    exists (
      select 1 from jobs
      where jobs.id = job_parts.job_id
        and jobs.technician_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from jobs
      where jobs.id = job_parts.job_id
        and jobs.technician_id = auth.uid()
    )
  );

-- ============================================================
-- job_photos
-- ============================================================
create policy job_photos_office_admin_all on job_photos
  for all
  to authenticated
  using (current_user_role() in ('office', 'admin'))
  with check (current_user_role() in ('office', 'admin'));

create policy job_photos_technician_select_own_job on job_photos
  for select
  to authenticated
  using (
    exists (
      select 1 from jobs
      where jobs.id = job_photos.job_id
        and jobs.technician_id = auth.uid()
    )
  );

create policy job_photos_technician_insert_own_job on job_photos
  for insert
  to authenticated
  with check (
    exists (
      select 1 from jobs
      where jobs.id = job_photos.job_id
        and jobs.technician_id = auth.uid()
    )
  );

-- ============================================================
-- job_otps — no client policies. RLS is enabled with zero grants to
-- `authenticated`/`anon`, so every client request is denied by default;
-- only the service role (which bypasses RLS) can read or write this
-- table, from the OTP issue/verify edge functions.
-- ============================================================

-- ============================================================
-- location_pings — technician can insert only their own rows. ONLY
-- admin can select; office gets no read access at all, not even
-- aggregated, per the product's location-privacy rule.
-- ============================================================
create policy location_pings_technician_insert_own on location_pings
  for insert
  to authenticated
  with check (technician_id = auth.uid());

create policy location_pings_admin_select on location_pings
  for select
  to authenticated
  using (current_user_role() = 'admin');

-- ============================================================
-- activity_log
-- ============================================================
create policy activity_log_insert_own on activity_log
  for insert
  to authenticated
  with check (actor_id = auth.uid());

create policy activity_log_office_admin_select on activity_log
  for select
  to authenticated
  using (current_user_role() in ('office', 'admin'));
