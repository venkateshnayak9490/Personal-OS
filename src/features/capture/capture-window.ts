/**
 * Quick capture runs as its own small installed app, "Personal OS Capture" (public/capture.webmanifest,
 * scope /capture). Chrome remembers window size per app, so the capture window stays small and the
 * main app keeps its own size, maximized or not. Ctrl+Alt+T/N/I start it (scripts/quick-capture-hotkeys.ps1).
 */
export const CAPTURE_SIZE = { w: 500, h: 340 };
export const CAPTURE_MANIFEST = '/capture.webmanifest';

const standalone = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;

/**
 * Point the page at the capture app's manifest, so Chrome offers to install "Personal OS Capture" from a
 * /capture tab. index.html always links the main app's manifest; Chrome notices the change.
 * Returns the undo.
 */
export function linkCaptureManifest(): () => void {
  // The production build links the main manifest; the dev server links none, so add one there.
  const found = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const link =
    found ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'manifest' }));
  const before = found?.getAttribute('href');
  link.setAttribute('href', CAPTURE_MANIFEST);
  // Leaving /capture in a tab: the rest of the app is the main app again.
  return () => {
    if (before) link.setAttribute('href', before);
    else link.remove();
  };
}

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
  if (!standalone()) return false;
  window.close();
  return true;
}
