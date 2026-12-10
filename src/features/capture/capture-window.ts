/**
 * The quick-capture window: Ctrl+Alt+T/N/I (desktop app, Windows) opens the installed app at /capture
 * in its own window. It shrinks itself to a small note-sized window, and puts the window back to its
 * old size before closing, because Chrome remembers the last size for the next launch of the app.
 */
export const CAPTURE_SIZE = { w: 500, h: 340 };

const standalone = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;

let restore: (() => void) | null = null;

/** Shrink to the capture size, centred in the upper part of the screen. Only in the installed app. */
export function shrinkToCapture(): void {
  if (!standalone() || restore) return;
  const before = { w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY };
  window.resizeTo(CAPTURE_SIZE.w, CAPTURE_SIZE.h);
  window.moveTo(
    Math.round((window.screen.availWidth - CAPTURE_SIZE.w) / 2),
    Math.round(window.screen.availHeight * 0.2),
  );
  // Closed with the window's own X: still hand Chrome back the old size.
  const back = () => {
    window.resizeTo(before.w, before.h);
    window.moveTo(before.x, before.y);
  };
  restore = back;
  window.addEventListener('pagehide', back, { once: true });
}

/** Close the capture window (installed app). In a browser tab it can't close, so it says false. */
export function closeCapture(): boolean {
  if (!standalone()) return false;
  restore?.();
  window.close();
  return true;
}
