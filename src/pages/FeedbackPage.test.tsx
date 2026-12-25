import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { db } from '@/core/db';
import { addFeedback } from '@/core/repos/feedback';
import { resetDb } from '@/test/db-reset';

const server = vi.hoisted(() => ({
  owner: { data: false as boolean | null, error: null as { message: string } | null },
  insert: vi.fn(async (_row: object) => ({ error: null as { code?: string; message: string } | null })),
  rows: [] as object[],
  removed: [] as string[],
}));
vi.mock('@/core/sync/supabase', () => ({
  supabaseBackend: {},
  syncConfigured: true,
  supabase: {
    rpc: async () => server.owner,
    from: () => ({
      insert: server.insert,
      select: () => ({ order: () => ({ limit: async () => ({ data: server.rows, error: null }) }) }),
      delete: () => ({
        eq: async (_c: string, id: string) => {
          server.removed.push(id);
          return { error: null };
        },
      }),
    }),
  },
}));
const { FeedbackPage } = await import('./FeedbackPage');

beforeEach(async () => {
  await resetDb();
  server.owner = { data: false, error: null };
  server.insert.mockReset().mockResolvedValue({ error: null });
});

it('sends only the unsent feedback, with the name given, and once', async () => {
  const user = userEvent.setup();
  const f = await addFeedback('Habits', 'Bigger buttons');
  render(<FeedbackPage />);
  await user.click(await screen.findByRole('button', { name: 'Send' }));
  const sheet = await screen.findByRole('dialog', { name: 'Send feedback' });
  await user.type(within(sheet).getByLabelText('Your name (optional)'), 'Ravi');
  await user.click(within(sheet).getByRole('button', { name: 'Send' }));
  await waitFor(async () => expect((await db.feedback.get(f.id))!.sentAt).toBeTruthy());
  expect(server.insert.mock.calls).toEqual([
    [{ id: f.id, name: 'Ravi', about: 'Habits', body: 'Bigger buttons' }],
  ]);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Send' })).toBeNull());
  expect(screen.queryByRole('region', { name: 'From others' })).toBeNull();
});

it('a failed send stays unsent; one the server already has counts as sent', async () => {
  const user = userEvent.setup();
  const f = await addFeedback('Habits', 'Bigger buttons');
  server.insert.mockResolvedValueOnce({ error: { message: 'no connection' } });
  server.insert.mockResolvedValueOnce({ error: { code: '23505', message: 'duplicate' } });
  render(<FeedbackPage />);
  await user.click(await screen.findByRole('button', { name: 'Send' }));
  const send = within(await screen.findByRole('dialog')).getByRole('button', { name: 'Send' });
  await user.click(send);
  await waitFor(() => expect(send).toBeEnabled());
  expect((await db.feedback.get(f.id))!.sentAt).toBeUndefined();
  await user.click(send);
  await waitFor(async () => expect((await db.feedback.get(f.id))!.sentAt).toBeTruthy());
});

it('the owner reads and deletes what others sent, and has no Send', async () => {
  const user = userEvent.setup();
  await addFeedback('Habits', 'My own note');
  server.owner = { data: true, error: null };
  server.rows = [
    { id: 'r1', name: null, about: 'Home', body: 'Too long', created_at: '2026-12-25T10:00:00Z' },
  ];
  render(<FeedbackPage />);
  const others = await screen.findByRole('region', { name: 'From others' });
  expect(await within(others).findByText('Too long')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  await user.click(within(others).getByRole('button', { name: /^Delete feedback from/ }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(server.removed).toEqual(['r1']));
  await waitFor(() => expect(screen.queryByText('Too long')).toBeNull());
});

it('no Send while the server isn’t set up for it', async () => {
  await addFeedback('Habits', 'Bigger buttons');
  server.owner = { data: null, error: { message: 'function not found' } };
  render(<FeedbackPage />);
  expect(await screen.findByRole('button', { name: 'Copy' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
});
