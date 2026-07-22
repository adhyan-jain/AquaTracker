# Supabase

## Applying migrations

Local development (requires the Supabase CLI and Docker):

```bash
supabase start
supabase db reset   # applies every migration in supabase/migrations in order
```

Against a hosted project:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Migrations are plain, ordered SQL files in `supabase/migrations/`, applied
in filename order:

1. `enums.sql` — shared enum types
2. `users.sql` — staff accounts table
3. `helper_functions.sql` — `current_user_role()`, `set_updated_at()`
4. `customers_amc.sql`
5. `attendance_routes.sql`
6. `jobs.sql`
7. `job_parts_photos_otps.sql`
8. `location_pings_activity_log.sql`
9. `users_update_guard.sql` — column-level guard trigger on `users`
10. `rls_policies.sql` — every RLS policy in the schema
11. `storage_job_photos.sql` — the `job-photos` storage bucket + upload policy

## No self-signup — accounts are admin-provisioned

There is no `allowed_users` table and no OAuth trigger in this schema.
Every account is created directly by an admin, through a service-role
edge function (see the project's auth rules in `CLAUDE.md`). That
function is not built yet as of this migration set.

**Before anyone can log in**, the two initial admin accounts must be
seeded once, directly via SQL/script, by the project owner — not through
any in-app flow (see Phase 2 of the project plan). Until that script
exists and has been run, the `users` table has no rows and nobody can
authenticate.

## RLS notes

- `job_otps` has no client-facing policies at all — only the service
  role (which bypasses RLS) can touch it, from OTP issue/verify edge
  functions.
- `location_pings` has no select policy for office — only admin can read
  location data, anywhere, per the product's privacy rule. Office reads
  job status, not location.
- Postgres RLS is row-level only, and Supabase's `authenticated` role is
  shared by every app role. Where the spec called for column-level
  restrictions (technicians updating only certain columns on `jobs`;
  users updating only `photo_url`/`push_token` on their own row), that's
  enforced by `BEFORE UPDATE` trigger functions
  (`enforce_technician_job_update`, `enforce_user_self_update`), not by
  Postgres grants. See `TECH_DEBT.md` for the follow-up (no automated
  test suite covers these triggers yet).
