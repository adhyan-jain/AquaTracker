# Technical Debt

Running list of things done pragmatically now that need revisiting later.
Add an entry whenever you knowingly cut a corner; remove/check off when fixed.

## Auth / Session

- [ ] **Web session storage falls back to `localStorage`, not encrypted.**
      `src/lib/supabase.ts` uses `expo-secure-store` on native, but
      SecureStore has no web implementation, so web (office/admin
      dashboard) falls back to plain `localStorage`. Acceptable for now
      since it's a desktop-browser internal tool, but revisit if the
      threat model changes (e.g. shared/kiosk machines in the office).

- [ ] **Auth edge functions (`admin-create-user`, `login`,
      `change-password`) have not been run end-to-end against a live
      Supabase project.** `supabase start` couldn't complete in this dev
      environment (Docker image pulls for `postgres`, `edge-runtime`, and
      `studio` hit intermittent TLS certificate errors, and the images
      are large). What's actually verified: the code type-checks and
      lints cleanly, and the logic has been traced by hand (lockout
      counting, column guards, temp password generation). What's NOT
      verified: an actual `admin-create-user` call creating a working
      login, the 5-attempt lockout firing for real, or forced
      password-change actually unblocking navigation. Run the manual
      test loop in `supabase/README.md` against a real project (or a
      machine where `supabase start` succeeds) before trusting this in
      production.

## Database / RLS

- [ ] **Column-level restrictions on `jobs` and `users` are enforced by
      triggers (denylist), not native column-grants.** Postgres RLS is
      row-level only; Supabase's `authenticated` role is shared across
      all app roles (technician/office/admin), so per-role column
      privileges via `GRANT UPDATE (col) ON ... TO ...` aren't possible
      without splitting DB roles. Current approach:
      `enforce_technician_job_update()` and `enforce_user_self_update()`
      trigger functions raise on disallowed column changes. This works
      but is easy to silently break if a column is renamed/added and the
      trigger isn't updated — no automated test currently guards this.
- [ ] **No automated RLS test suite.** Policies in
      `supabase/migrations/*_rls_policies.sql` are unverified beyond
      manual review. Should add pgTAP or a scripted test (create
      technician/office/admin test users, assert expected
      access/denial) before this schema is trusted in production.
- [ ] **No `updated_at` triggers wired for every mutable table**, only
      `jobs`, `customers`, `amc_contracts`. If new tables gain an
      `updated_at` column, remember to attach `set_updated_at()`.

## Maps

- [ ] **MapLibre only installed for native; no `Map.web.tsx` yet.**
      `@maplibre/maplibre-react-native` has no web renderer. Admin's live
      map (web dashboard) will need a separate MapLibre GL JS
      implementation behind a `.web.tsx` platform split — not built yet.

## Tooling

- [ ] **`npm audit` reports moderate/high vulnerabilities** pulled in
      transitively by Expo/RN tooling (dev-time only, not shipped in the
      app bundle as far as reviewed, but not individually triaged).
      Re-run `npm audit` and check before any production release.
- [ ] **No CI configured** — lint/typecheck/tests only run locally so
      far.

## Style guide screen

- [ ] `app/style-guide.tsx` is a temporary sanity-check route. Delete it
      once every component in `src/components/` is exercised by a real
      screen, so it doesn't linger as unreachable dead weight.
