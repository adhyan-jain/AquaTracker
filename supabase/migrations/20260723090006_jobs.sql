create table jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id),
  technician_id uuid references users (id),
  job_type job_type not null,
  status job_status not null default 'unassigned',
  scheduled_at timestamptz,
  assigned_at timestamptz,
  en_route_at timestamptz,
  reached_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  notes text,
  payment_method payment_method,
  payment_amount numeric(10, 2),
  odometer_start numeric(8, 2),
  odometer_end numeric(8, 2),
  distance_km numeric(8, 2),
  otp_verified boolean not null default false,
  created_by uuid references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index jobs_technician_id_idx on jobs (technician_id);
create index jobs_customer_id_idx on jobs (customer_id);
create index jobs_status_idx on jobs (status);
create index jobs_scheduled_at_idx on jobs (scheduled_at);

alter table jobs enable row level security;

create trigger jobs_set_updated_at
  before update on jobs
  for each row execute function set_updated_at();

-- RLS is row-level only, and Supabase's `authenticated` Postgres role is
-- shared by every app role (technician/office/admin) — there's no way to
-- grant column-level UPDATE privileges per app role without splitting DB
-- roles. This trigger enforces the column restriction instead: a
-- technician may update lifecycle/notes/payment/odometer fields on their
-- own job, but not reassign it, change its type, or touch audit columns.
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
      or new.scheduled_at is distinct from old.scheduled_at
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at
    then
      raise exception 'technicians may not modify assignment, scheduling, or audit columns on a job';
    end if;
  end if;
  return new;
end;
$$;

create trigger jobs_enforce_technician_update
  before update on jobs
  for each row execute function enforce_technician_job_update();
