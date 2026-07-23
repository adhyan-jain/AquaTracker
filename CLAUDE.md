# Project rules for Claude Code

Do not overcomplicate the folder structure, keep it easy to navigate. No unecessary folders.

## Stack

Expo (React Native) + TypeScript, Supabase (Postgres/Auth/Storage/Edge
Functions/Realtime), MapLibre GL for maps, SheetJS for Excel export,
expo-location + expo-task-manager for tracking, expo-sqlite for offline
queue, expo-secure-store for session storage.

No LLM calls anywhere in the app. No routing/directions APIs. Distance =
haversine over stored GPS pings.

## Auth (phone + password, admin-provisioned — NOT OAuth, NOT self-signup)

- Staff never sign themselves up. An admin creates every account from
  their interface (phone number, name, role). This calls a server-side
  Supabase Edge Function using the service role key — NEVER the service
  role key on the client, NEVER account-creation logic in the app
  bundle. This is the single most important security rule in this
  project: the service role key must never leave server-side edge
  function code.
- Account creation generates a random temporary password, creates the
  Supabase Auth user with phone as identifier, creates the matching
  users profile row, and returns the temp password to the admin's screen
  once (not logged, not stored anywhere in plaintext).
- Every account has must_change_password = true until the person changes
  it on first login. The app must force this before allowing any other
  screen.
- Passwords: minimum 8 characters, enforced server-side in the edge
  function (client-side checks are UX only, never trust them alone).
  Supabase Auth handles bcrypt hashing — never write custom hashing.
- Login attempts are rate-limited per phone number server-side (e.g. 5
  attempts then a 15-minute lockout), tracked via columns on users
  (failed_login_attempts, locked_until).
- Sessions stored via expo-secure-store (OS encrypted keystore), never
  AsyncStorage or any plaintext storage.
- The two initial admin accounts are seeded once directly via SQL/script
  by the project owner, not through any in-app flow.

## Roles — enforce in both UI and Postgres RLS

- technician: sees/edits only their own assigned jobs and their own
  location pings (write-only, can't read others').
- office: sees all jobs and technician job-status, customers, AMC,
  exports. Office does NOT get live location or route/path history — no
  map with technician positions, no polylines, nothing geolocation
  related, anywhere, including exports.
- admin: everything office has, plus live location map of all
  technicians and full route/path history per technician per day, plus
  user/account management.

## Design system — apply consistently across every screen

- Purpose: this is a service-based small business's daily-use internal
  tool. Users include middle-aged office staff who are not tech-heavy.
  Prioritize clarity and confidence over trendiness, but it should still
  look modern and professional, not like a bare admin panel or a boring
  enterprise form.
- Color: blue-led palette (fits a water/RO purifier business) — a
  trustworthy mid-to-deep blue as the primary action color (e.g. in the
  #0B5FA5–#1668B8 range), a lighter blue/cyan accent for secondary
  highlights, white/very light blue-grey backgrounds, a warm accent
  color reserved only for warnings/errors (e.g. amber/red), status
  colors distinct from the brand blue (green = completed, amber =
  in-progress, grey = unassigned, red = cancelled/overdue) so status
  never gets confused with a button.
- Typography: minimum 16px body text, clear size jump for headings, a
  legible sans-serif (system font is fine), avoid low-contrast grey text
  on white — use dark navy/charcoal on light backgrounds for real
  readability.
- Touch targets: minimum 44x44pt on any tappable element, generous
  spacing between list rows and buttons — this will be used on phones by
  people standing at a customer's door, not sitting at a desk.
- Navigation: always label icons with text, don't rely on icon-only nav
  for anything beyond very common actions (home, back). Keep the number
  of primary nav items small and consistent. No hidden gesture-only
  actions (e.g. swipe-to-delete) without a visible affordance/fallback
  button too.
- Components: cards with clear spacing and subtle elevation/shadow
  rather than dense tables on mobile; status shown as colored pills/
  badges with text, not color alone. Empty states get a short friendly
  message and a clear next action, never a blank screen.
- Responsiveness: the app runs as a phone app (technicians) and a web
  dashboard (office/admin on a laptop/desktop). Build layouts that
  reflow properly at phone width, tablet width, and a wide desktop
  browser — the dispatch board and live map especially need to make
  good use of a wide screen, not just stretch a phone layout.
- Motion: light, purposeful transitions (screen transitions, button
  press feedback) — avoid heavy animation that feels gimmicky or slows
  people down on a work tool.

## Git commits

Commit at the end of every phase (and at meaningful checkpoints inside a
large phase). Plain, descriptive, conventional-commit style messages
(feat:, fix:, chore:). Do NOT add a "Co-Authored-By: Claude" trailer or
any mention of Claude/Anthropic/AI assistance in any commit message.

## Config

Keep src/config.ts with feature flags, most importantly ENABLE_SMS_OTP
(boolean, default false). All SMS UI/edge function calls must check this
flag and no-op cleanly when false.
