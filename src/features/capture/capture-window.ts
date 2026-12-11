/**
 * Quick capture opens in a Chrome app window of its own (chrome.exe --app=<url>/capture, from the hotkeys
 * that scripts/quick-capture-hotkeys.ps1 makes), not in the installed Personal OS window. Chrome keeps that
 * window's size apart from the installed app's, so the main app stays maximized if you keep it that way.
 * Same browser profile, so the same data.
 */
import { getCurrentWindow } from '@tauri-apps/api/window';
import { isDesktopApp } from '@/lib/platform';

export const CAPTURE_SIZE = { w: 500, h: 340 };

const standalone = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;

/** Small and centred in the upper part of the screen. Only in an app window, never in a browser tab. */
export function shrinkToCapture(): void {
  if (!standalone()) return;
  window.resizeTo(CAPTURE_SIZE.w, CAPTURE_SIZE.h);
  window.moveTo(
    Math.round((window.screen.availWidth - CAPTURE_SIZE.w) / 2),
    Math.round(window.screen.availHeight * 0.2),
  );
}

/** Close the capture window (app window). In a browser tab it can't close, so it says false. */
export function closeCapture(): boolean {
  if (isDesktopApp) {
    void getCurrentWindow().close();
    return true;
  }
  if (!standalone()) return false;
  window.close();
  return true;
}
