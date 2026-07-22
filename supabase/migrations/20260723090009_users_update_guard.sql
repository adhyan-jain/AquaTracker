-- Column-level guard for `users`, mirroring the jobs trigger: RLS alone
-- can only gate rows, not columns, and every app role shares the
-- `authenticated` Postgres role. A user may update their own photo_url
-- and push_token; everything else (role, lockout fields,
-- must_change_password, etc.) requires admin or the service role
-- (edge functions), so a locked-out user can never clear their own lock.
create or replace function enforce_user_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if current_user_role() = 'admin' then
    return new;
  end if;

  if new.id = auth.uid() then
    if new.role is distinct from old.role
      or new.phone is distinct from old.phone
      or new.name is distinct from old.name
      or new.is_active is distinct from old.is_active
      or new.must_change_password is distinct from old.must_change_password
      or new.failed_login_attempts is distinct from old.failed_login_attempts
      or new.locked_until is distinct from old.locked_until
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at
    then
      raise exception 'users may only update their own photo_url and push_token';
    end if;
    return new;
  end if;

  raise exception 'not authorized to update this user row';
end;
$$;

create trigger users_enforce_self_update
  before update on users
  for each row execute function enforce_user_self_update();
