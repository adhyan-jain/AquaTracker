# AquaOps field app (Android)

`patches/` changes two things in expo-location (applied by `npm install`): the location service starts again after the phone restarts, and the saved interval is not lost then. Check both when upgrading Expo.

The technician side of AquaOps. It shows the AquaOps technician screens and records the route during duty hours,
with the screen off, the app closed, or after the phone restarts. AquaOps (the office dashboard) holds all the data
and decides duty hours. A phone that is switched off records nothing.

- `src/App.tsx`: the screens and the permission steps
- `src/tracking.ts`: the background recording

Build (JDK 17 and the Android SDK): `npx expo prebuild -p android && cd android && ./gradlew assembleRelease`
