-- Raw GPS trail. Distance is computed client/server-side via haversine
-- over these points — no routing/directions API involved anywhere.
create table location_pings (
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references users (id),
  job_id uuid references jobs (id),
  latitude double precision not null,
  longitude double precision not null,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index location_pings_technician_id_idx on location_pings (technician_id);
create index location_pings_recorded_at_idx on location_pings (recorded_at);

alter table location_pings enable row level security;

create table activity_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users (id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index activity_log_actor_id_idx on activity_log (actor_id);
create index activity_log_entity_idx on activity_log (entity_type, entity_id);

alter table activity_log enable row level security;
