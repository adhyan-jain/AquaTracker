create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  address text,
  latitude double precision,
  longitude double precision,
  notes text,
  created_by uuid references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customers_phone_idx on customers (phone);

alter table customers enable row level security;

create trigger customers_set_updated_at
  before update on customers
  for each row execute function set_updated_at();

create table amc_contracts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  service_frequency_months int not null default 3,
  amount numeric(10, 2),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  notes text,
  created_by uuid references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index amc_contracts_customer_id_idx on amc_contracts (customer_id);
create index amc_contracts_status_idx on amc_contracts (status);

alter table amc_contracts enable row level security;

create trigger amc_contracts_set_updated_at
  before update on amc_contracts
  for each row execute function set_updated_at();
