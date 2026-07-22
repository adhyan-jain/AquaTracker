# RO Service Tracker

Internal tool for a water/RO purifier service business: technicians track
jobs and location from the field, office staff dispatch and manage jobs,
admins get the live map and full route history.

## Stack

Expo (React Native) + TypeScript, Supabase (Postgres/Auth/Storage/Edge
Functions/Realtime), MapLibre GL for maps, SheetJS (`xlsx`) for Excel
export, `expo-location` + `expo-task-manager` for background tracking,
`expo-sqlite` for an offline queue, `expo-secure-store` for session
storage.

## Prerequisites

- Node.js and npm
- The Expo CLI is run via `npx`, no global install needed
- For native builds: Android Studio + an emulator (or a physical device
  with USB debugging)

## Setup

```bash
npm install
cp .env.example .env
# fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
```

## Running

```bash
npx expo start          # dev server, scan QR with Expo Go or a dev client
npx expo start --web    # web (office/admin dashboard target)
```

### Native / MapLibre

`@maplibre/maplibre-react-native` is not part of Expo Go and needs a
custom dev client:

```bash
npx expo prebuild --platform android   # generates /android (gitignored)
npx expo run:android                   # builds and installs the dev client
```

MapLibre has no web renderer, so map screens will need a platform split
later (`Map.native.tsx` using `@maplibre/maplibre-react-native`,
`Map.web.tsx` using MapLibre GL JS directly) — not built yet, this phase
only wires up the package and config plugin.

## Project structure

```
/app             expo-router routes
  /auth          login
  /technician    technician job list / job detail
  /office        dispatch board, customers, AMC, exports
  /admin         everything office has, plus live map + route history
  style-guide.tsx  temporary component/color sanity-check screen — delete
                   once every component has a real screen using it
/src
  /theme         color, spacing, typography, radius tokens
  /components    Button, Card, StatusBadge, TextField, ScreenHeader, EmptyState
  /lib           supabase.ts — Supabase client (secure-store backed session)
  /types         shared domain types
  /hooks         shared hooks
  config.ts      feature flags (e.g. ENABLE_SMS_OTP), env re-exports
```

## Linting & formatting

```bash
npm run lint
npm run format
```
