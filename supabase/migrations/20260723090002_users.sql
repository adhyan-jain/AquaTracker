-- Staff accounts. Rows are created by an admin via a service-role edge
-- function, never through self-signup — there is no allowed_users /
-- OAuth-trigger table in this model.

create table users (
  id uuid primary key references auth.users (id) on delete cascade,
  phone text not null unique,
  name text not null,
  role user_role not null,
  photo_url text,
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  failed_login_attempts int not null default 0,
  locked_until timestamptz,
  push_token text,
  created_by uuid references users (id),
  created_at timestamptz not null default now()
);

create index users_role_idx on users (role);
create index users_created_by_idx on users (created_by);

alter table users enable row level security;
