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

- [ ] **The auth edge functions were verified against a hand-assembled
      stack, not `supabase start`.** `supabase start` still can't
      complete here — the `supabase/postgres` image pull stalls
      indefinitely (other images from the same registry pull fine, so
      it's that image, not the network). The three functions were
      instead run against real GoTrue + real PostgREST + stock
      `postgres:16` with the project's own migrations applied, driving
      the actual function source. What that covers: admin seeding,
      admin/technician login, forced password change, admin-create-user
      (including the 403 for non-admins), the 5-attempt lockout, lockout
      expiry, inactive accounts, and the generic "unknown phone"
      message. It found and fixed a real bug (see the `login` note in
      git history: sign-in on the shared admin client silently
      downgraded later writes off the service role).
      What's still NOT verified: the Deno edge runtime itself, Kong
      routing, storage policies, and the client-side navigation gate
      (that `must_change_password` actually blocks other screens in the
      running app — the server side of it is verified). Re-run the loop
      in `supabase/README.md` on a machine where `supabase start`
      succeeds before production.

- [ ] **`users_select_all` lets any authenticated staff member read
      every `users` row**, including `failed_login_attempts`,
      `locked_until`, and `push_token`. Technicians only need their own
      row plus perhaps names of colleagues. Tighten to a column-limited
      view or per-role policy before production.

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

## Customers / Jobs

- [ ] **Dates and times are typed as text, not picked.** The job form
      takes `YYYY-MM-DD` and 24-hour `HH:MM` in plain `TextField`s
      (validated client-side, and the DB rejects an end-before-start
      window). That's workable but not what a middle-aged office user
      standing at a desk deserves — swap in a real date/time picker
      that works on both native and web.
- [ ] **No pagination on the customer or job lists.** Both fetch every
      matching row. Fine at a few hundred rows, not at a few thousand —
      add range-based paging (and server-side sorting for the desktop
      job table, which currently can't be re-sorted by column).
- [ ] **Job lists refetch wholesale on focus.** Simple and always
      correct, but it re-queries on every tab switch. Worth a proper
      cache / realtime subscription once the screens settle.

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
