import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { resetDb } from '@/test/db-reset';

const auth = vi.hoisted(() => ({
  signInWithOtp: vi.fn(async () => ({ error: null })),
  verifyOtp: vi.fn(async () => ({ error: null })),
}));
vi.mock('@/core/sync/supabase', () => ({
  supabase: { auth },
  supabaseBackend: {},
  syncConfigured: true,
}));
vi.mock('./SyncRunner', () => ({
  syncNow: vi.fn(),
  useSync: () => ({ session: null, state: 'idle', lastAt: 0, error: '', conflicts: 0 }),
}));
const { AccountCard } = await import('./AccountCard');

beforeEach(resetDb);

it('signs in with the code from the email, for the desktop app where the link opens the browser', async () => {
  const user = userEvent.setup();
  render(<AccountCard />);
  await user.type(screen.getByLabelText('Email'), 'me@example.com');
  await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
  await user.type(await screen.findByLabelText('Code from the email'), '123456');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() =>
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'me@example.com', token: '123456', type: 'email' }),
  );
  expect(auth.signInWithOtp).toHaveBeenCalledTimes(1);
});
