-- Fields the customer and job forms need that the initial schema didn't
-- carry.
--
-- Customers gain the address parts the office actually files people under
-- (area and pincode); lat/lng stay null until phase 6 adds geocoding.
alter table customers
  add column area text,
  add column pincode text;

create index customers_area_idx on customers (area);

-- Jobs move from a single `scheduled_at` timestamp to a date plus an
-- arrival window, which is how the office actually promises a visit
-- ("Tuesday, 10am-1pm"). Keeping both would leave two competing answers to
-- "when is this job scheduled", so scheduled_at is dropped rather than left
-- behind — nothing has been written to it yet.
alter table jobs
  drop column scheduled_at;

alter table jobs
  add column description text,
  add column scheduled_date date,
  add column window_start time,
  add column window_end time,
  -- Distinct from created_by: the office user who booked the job may not be
  -- the one who later assigns it to a technician.
  add column assigned_by uuid references users (id);

-- jobs_scheduled_at_idx went with the column it indexed.
create index jobs_scheduled_date_idx on jobs (scheduled_date);

-- A window that ends before it starts is always a data-entry mistake.
alter table jobs
  add constraint jobs_window_order_check
  check (window_start is null or window_end is null or window_end >= window_start);

-- The technician column guard referenced scheduled_at; it has to guard the
-- replacement scheduling columns instead, or technicians could silently
-- reschedule their own jobs.
create or replace function enforce_technician_job_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user_role() = 'technician' then
    if new.customer_id is distinct from old.customer_id
      or new.technician_id is distinct from old.technician_id
      or new.job_type is distinct from old.job_type
      or new.scheduled_date is distinct from old.scheduled_date
      or new.window_start is distinct from old.window_start
      or new.window_end is distinct from old.window_end
      or new.description is distinct from old.description
      or new.assigned_by is distinct from old.assigned_by
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at
    then
      raise exception 'technicians may not modify assignment, scheduling, or audit columns on a job';
    end if;
  end if;
  return new;
end;
$$;
