import { beforeEach, expect, it, vi } from 'vitest';

const ln = vi.hoisted(() => ({
  checkPermissions: vi.fn(async () => ({ display: 'granted' })),
  requestPermissions: vi.fn(),
  getPending: vi.fn(async () => ({ notifications: [] as { id: number }[] })),
  cancel: vi.fn(async () => {}),
  schedule: vi.fn(async () => ({ notifications: [] })),
  addListener: vi.fn(),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: ln }));
const { notificationId, scheduleOnDevice } = await import('./device-notifications');

beforeEach(() => vi.clearAllMocks());

const row = (id: string, at: number) => ({
  id,
  fire_at: new Date(at).toISOString(),
  title: id,
  body: '',
  url: '/',
});

it('gives each reminder a stable positive int id', () => {
  expect(notificationId('tasks:a:1')).toBe(notificationId('tasks:a:1'));
  expect(notificationId('tasks:a:1')).not.toBe(notificationId('tasks:a:2'));
  expect(notificationId('x'.repeat(500))).toBeGreaterThanOrEqual(0);
  expect(notificationId('x'.repeat(500))).toBeLessThan(2 ** 31);
});

it('schedules future reminders, skips past ones and cancels ones no longer due', async () => {
  const now = 1_000_000;
  ln.getPending.mockResolvedValueOnce({
    notifications: [{ id: notificationId('old') }, { id: notificationId('keep') }],
  });
  await scheduleOnDevice([row('keep', now + 60_000), row('past', now - 1)], now);
  expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: notificationId('old') }] });
  const [{ notifications }] = ln.schedule.mock.calls[0] as unknown as [{ notifications: { id: number }[] }];
  expect(notifications.map((n) => n.id)).toEqual([notificationId('keep')]);
});

it('schedules nothing without notification permission', async () => {
  ln.checkPermissions.mockResolvedValueOnce({ display: 'denied' });
  await scheduleOnDevice([row('a', Date.now() + 60_000)]);
  expect(ln.schedule).not.toHaveBeenCalled();
});

it('sends a test notification only when notifications are allowed', async () => {
  const { testOnDevice } = await import('./device-notifications');
  expect(await testOnDevice()).toBe(true);
  expect(ln.schedule).toHaveBeenCalledOnce();
  ln.checkPermissions.mockResolvedValueOnce({ display: 'denied' });
  expect(await testOnDevice()).toBe(false);
  expect(ln.schedule).toHaveBeenCalledOnce();
});

it('rescheduling leaves a pending test notification alone', async () => {
  ln.getPending.mockResolvedValueOnce({ notifications: [{ id: -1 }, { id: 42 }] });
  await scheduleOnDevice([], 0);
  expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: 42 }] });
});
