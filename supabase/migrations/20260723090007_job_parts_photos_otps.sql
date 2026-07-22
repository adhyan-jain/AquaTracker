create table job_parts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs (id) on delete cascade,
  part_name text not null,
  quantity int not null default 1,
  unit_price numeric(10, 2),
  warranty_months int,
  created_by uuid references users (id),
  created_at timestamptz not null default now()
);

create index job_parts_job_id_idx on job_parts (job_id);

alter table job_parts enable row level security;

create table job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs (id) on delete cascade,
  photo_type photo_type not null,
  storage_path text not null,
  uploaded_by uuid references users (id),
  created_at timestamptz not null default now()
);

create index job_photos_job_id_idx on job_photos (job_id);

alter table job_photos enable row level security;

-- OTP used to verify a technician is physically at the job site before a
-- job can be marked completed. No client-facing policies at all: issuance
-- and verification are both edge-function (service role) operations.
create table job_otps (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs (id) on delete cascade,
  otp_code text not null,
  purpose text not null default 'job_completion',
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index job_otps_job_id_idx on job_otps (job_id);

alter table job_otps enable row level security;
