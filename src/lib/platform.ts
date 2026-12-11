import { Capacitor } from '@capacitor/core';

/** True inside the Personal OS desktop app (Tauri), which injects this global into its pages. */
export const isDesktopApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** True inside the Personal OS Android app (Capacitor). */
export const isAndroidApp = Capacitor.getPlatform() === 'android';

/** An installed native app: its files ship inside it, so no service worker, update prompt or web push. */
export const isNativeApp = isDesktopApp || isAndroidApp;
