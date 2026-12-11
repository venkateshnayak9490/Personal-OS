import { App } from '@capacitor/app';
import { useEffect } from 'react';
import { isAndroidApp } from '@/lib/platform';

/**
 * Android's back button: closes an open sheet or dialog first (as Esc does), then goes back,
 * and leaves the app from the first page.
 */
export function useAndroidBack(): void {
  useEffect(() => {
    if (!isAndroidApp) return;
    const handle = App.addListener('backButton', ({ canGoBack }) => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        const target = document.activeElement ?? document.body;
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else if (canGoBack) history.back();
      else void App.exitApp();
    });
    return () => void handle.then((h) => h.remove());
  }, []);
}
