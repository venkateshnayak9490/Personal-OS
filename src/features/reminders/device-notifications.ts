import { LocalNotifications } from '@capacitor/local-notifications';
import type { QueueRow } from './PushScheduler';

/** Android wants int ids; the queue's string ids hash to a stable one, so rescheduling replaces. */
export function notificationId(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  return h >>> 1; // positive 31-bit
}

/**
 * The Android app's reminders: the same rows the server's push queue gets, scheduled on the phone
 * itself, so they fire with the app closed and offline. Asks for notification permission once.
 */
export async function scheduleOnDevice(rows: QueueRow[], at = Date.now()): Promise<void> {
  let { display } = await LocalNotifications.checkPermissions();
  if (display === 'prompt' || display === 'prompt-with-rationale')
    ({ display } = await LocalNotifications.requestPermissions());
  if (display !== 'granted') return;

  const want = rows
    .filter((r) => Date.parse(r.fire_at) > at)
    .map((r) => ({
      id: notificationId(r.id),
      title: r.title,
      body: r.body,
      schedule: { at: new Date(r.fire_at), allowWhileIdle: true },
      extra: { url: r.url },
    }));
  const ids = new Set(want.map((n) => n.id));
  const { notifications: pending } = await LocalNotifications.getPending();
  const gone = pending.filter((p) => !ids.has(p.id)).map((p) => ({ id: p.id }));
  if (gone.length) await LocalNotifications.cancel({ notifications: gone });
  if (want.length) await LocalNotifications.schedule({ notifications: want });
}

/** Tapping a reminder opens its page. Returns the undo. */
export function onNotificationTap(go: (url: string) => void): () => void {
  const handle = LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    const url: unknown = e.notification.extra?.url;
    if (typeof url === 'string' && url.startsWith('/')) go(url);
  });
  return () => void handle.then((h) => h.remove());
}
