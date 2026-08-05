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
Every account is created directly by an admin, through the
`admin-create-user` edge function (see `supabase/functions/`), which
verifies the caller is an admin server-side before doing anything.

**Before anyone can log in**, the two initial admin accounts must be
seeded once, directly via script, by the project owner — not through any
in-app flow, since `admin-create-user` itself requires an existing admin
to call it. Use `supabase/seed-admins.ts`:

```bash
# local dev — get the service role key from `supabase status`
SUPABASE_URL=http://127.0.0.1:54321 \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
deno run --allow-net --allow-env supabase/seed-admins.ts

# hosted project — service role key from Project Settings > API
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
deno run --allow-net --allow-env supabase/seed-admins.ts
```

Edit the `INITIAL_ADMINS` array in that script with the real phone
numbers/names before running it. It prints each temp password once —
hand them to the two admins directly, don't store them anywhere. Each
seeded account has `must_change_password = true`, so they're forced
through the change-password screen on first login, same as any
admin-created account.

Until this script has been run, the `users` table has no rows and nobody
can authenticate.

## Edge Functions

`supabase/functions/`:

- `admin-create-user` — creates a staff account (phone, name, role).
  Caller must be an authenticated admin (verified server-side against
  the `users` table, not trusted from the client). Generates a random
  temp password, creates the auth user, inserts the `users` row, logs to
  `activity_log`, and returns the temp password once.
- `login` — wraps Supabase's phone/password sign-in with server-side
  rate limiting: checks `locked_until`/`failed_login_attempts` before
  attempting auth, locks the account for 15 minutes after 5 failed
  attempts, resets the counter on success. Returns a session
  (access/refresh token) for the client to hand to
  `supabase.auth.setSession(...)`.
- `change-password` — requires an authenticated session, enforces an
  8-character minimum server-side, updates the auth password, and clears
  `must_change_password`.

All three use the service role key, which is only ever read from the
Edge Function runtime's own environment (`SUPABASE_SERVICE_ROLE_KEY`) —
it must never be set as an `EXPO_PUBLIC_*` variable or otherwise ship in
the app bundle.

Serve locally:

```bash
supabase functions serve
```

Deploy:

```bash
supabase functions deploy admin-create-user login change-password
```

## Manual test loop (do this before trusting the auth flow)

The server side of this loop has been run end-to-end against real GoTrue
and PostgREST (see `TECH_DEBT.md` for exactly what was and wasn't
covered, and why it wasn't plain `supabase start`). Steps 3 and 5 below
also assert client-side navigation behaviour, which has *not* been
exercised in a running app yet — do those by hand. Once you have a
working local or hosted project:

1. `supabase start` (or link a hosted project), apply migrations, deploy
   the three edge functions.
2. Run `seed-admins.ts` to create the two initial admins.
3. Log in as an admin at `/auth/login` with the printed temp password —
   confirm you land on the forced change-password screen and can't
   navigate anywhere else until you set a new password.
4. As that admin, go to `/admin/users` and create a technician account.
   Confirm the temp password is shown once with a working copy button.
5. On a second session (different browser/device or incognito), log in
   as the new technician with the temp password — confirm the same
   forced change-password gate, and that after changing it you land on
   `/technician`, not `/office` or `/admin`.
6. Deliberately fail the technician's password 5 times in a row — confirm
   the 6th attempt (even with the correct password) is rejected with a
   lockout message, and that it clears after the 15-minute window (or
   after manually clearing `locked_until` in the `users` table for a
   faster test).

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
