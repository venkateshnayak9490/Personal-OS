# Desktop app (Windows, prototype)

The same web app in a native window, built with [Tauri 2](https://v2.tauri.app). Free to build and use.

## What it adds over the browser app

- Stays in the tray when you close the window, so reminders keep showing.
- Ctrl+Alt+T / N / I open a small quick-capture window from anywhere. Another program that owns
  these keys first wins; the app keeps working without them.
- `personal-os.exe --capture=task|note|idea` opens only the capture window.
  `scripts\quick-capture-hotkeys.ps1` points the Ctrl+Alt Start menu shortcuts at it (it finds an
  installed copy, or pass `-Exe <path>`), so the keys work even when the app isn't running.
- Opening it again focuses the running app instead of starting a second copy.
- No service worker: the app's files ship inside it.

## Build

Needs, once: Rust (`winget install Rustlang.Rustup`) and Microsoft C++ Build Tools
(`winget install Microsoft.VisualStudio.2022.BuildTools`, "Desktop development with C++").

```powershell
npm run desktop:build
```

Output: `src-tauri\target\release\personal-os.exe` and the installer
`src-tauri\target\release\bundle\nsis\Personal OS_<version>_x64-setup.exe`.
`npm run desktop` runs it against the dev server instead.

## Data and sign-in

The desktop app has its own local storage (separate from Chrome). Sign in under Settings → Data to
sync your data into it. Click the link in the sign-in email: the browser asks to open Personal OS, and
the app finishes signing in. Each launch registers the `app.personalos.desktop://` address with
Windows for the current user, so the link reaches whichever copy of the exe you last ran. That
address must be in Supabase → Authentication → URL Configuration → Redirect URLs, or the link opens
the website instead. The app uses PKCE, so the link is useless to any other program.
