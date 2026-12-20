# Android app (prototype)

The same web app inside a native Android app, built with [Capacitor 8](https://capacitorjs.com).
Free: installed straight onto your phone, no Play Store account.

## What it adds over the browser app

- Reminders are scheduled on the phone itself, so they fire with the app closed and offline. They
  are the same reminders the server queues for other devices, on time (exact alarms). The first
  run asks for notification permission.
- Tapping a reminder opens its page.
- The back button closes an open sheet first, then goes back, then leaves the app.
- No service worker or web push: the app's files ship inside it. Updating means installing a new
  build.

## Build

Needs, once: OpenJDK 21 (`winget install Microsoft.OpenJDK.21`) and the Android SDK command-line
tools with `platform-tools`, `platforms;android-36` and `build-tools;36.0.0`. Set `JAVA_HOME` and
`ANDROID_HOME`. `.env.local` must hold the Supabase URL and publishable key (see `.env.example`),
or the app can't sign in.

```powershell
npm run android:build
cd android; .\gradlew.bat assembleDebug
```

Output: `android\app\build\outputs\apk\debug\app-debug.apk`. To put it on a phone with USB debugging
on: `adb install -r android\app\build\outputs\apk\debug\app-debug.apk`.

## Release build (the one to install)

`.\gradlew.bat assembleRelease` gives `android\app\build\outputs\apk\release\app-release.apk`:
debugging off and signed with your own key. The key and its passwords live outside the repo in
`%USERPROFILE%\personal-os-signing\` (`release.jks` plus `keystore.properties`). Without that folder
the release APK comes out unsigned and won't install.

Back that folder up somewhere private, and never commit or share it. Every update must be signed with
the same key: if the key is lost, the next version installs only after you uninstall the old one,
which also deletes data that hasn't synced.

The app's data is left out of Android's cloud backup (`allowBackup="false"`). Sync is the backup.

## Data and sign-in

The app has its own local storage, so sign in under Settings → Data to bring your data over. Tap the
link in the sign-in email on the phone: it opens the app (`app.personalos.mobile://signin`), which
finishes signing in. That address must be in Supabase → Authentication → URL Configuration →
Redirect URLs; if it isn't, the link opens the website instead. The app uses PKCE, so the link is
useless to any other app that claims the same address.

Supabase's built-in emails have no code to type. The code box only works once custom SMTP is set up
and the Magic Link template includes `{{ .Token }}`.
