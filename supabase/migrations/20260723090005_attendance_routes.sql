create table attendance (
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references users (id),
  work_date date not null default current_date,
  check_in_at timestamptz,
  check_out_at timestamptz,
  check_in_latitude double precision,
  check_in_longitude double precision,
  check_out_latitude double precision,
  check_out_longitude double precision,
  created_at timestamptz not null default now(),
  unique (technician_id, work_date)
);

create index attendance_technician_id_idx on attendance (technician_id);

alter table attendance enable row level security;

-- Route metadata only (start/end, distance summary). The live path itself
-- (individual GPS pings / polyline) lives in location_pings, which has its
-- own, much stricter, admin-only read policy below.
create table routes (
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references users (id),
  work_date date not null default current_date,
  started_at timestamptz,
  ended_at timestamptz,
  total_distance_km numeric(8, 2),
  created_at timestamptz not null default now(),
  unique (technician_id, work_date)
);

create index routes_technician_id_idx on routes (technician_id);

alter table routes enable row level security;
