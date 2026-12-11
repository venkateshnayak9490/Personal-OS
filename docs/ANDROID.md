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

## Data and sign-in

The app has its own local storage. Sign in under Settings → Data with the code from the sign-in
email. The link would open the browser instead of the app. Supabase's email template must include
`{{ .Token }}` for the code to appear.
