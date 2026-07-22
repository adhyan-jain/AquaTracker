-- Shared helpers used by RLS policies and triggers further down.

-- SECURITY DEFINER so it can read `users` regardless of the caller's own
-- RLS visibility into that table (avoids recursive-policy issues).
create or replace function current_user_role()
returns user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from users where id = auth.uid();
$$;

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
