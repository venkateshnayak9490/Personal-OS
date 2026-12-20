import { expect, it, vi } from 'vitest';

vi.mock('@capacitor/app', () => ({ App: {} }));
vi.mock('@tauri-apps/plugin-deep-link', () => ({}));
vi.mock('@/core/sync/supabase', () => ({ supabase: null }));
const { signinCode } = await import('./native-signin');

it('reads the code from the sign-in link', () => {
  expect(signinCode('app.personalos.mobile://signin?code=abc-123')).toEqual({ code: 'abc-123' });
});

it('reports the server error from a failed link', () => {
  expect(
    signinCode('app.personalos.mobile://signin#error=access_denied&error_description=Email+link+has+expired'),
  ).toEqual({ error: 'Email link has expired' });
  expect(signinCode('app.personalos.mobile://signin')).toHaveProperty('error');
});

it('ignores other links', () => {
  expect(signinCode('https://example.com/signin?code=abc')).toBeNull();
});

it('reads the code from the desktop app link too', () => {
  expect(signinCode('app.personalos.desktop://signin?code=xyz')).toEqual({ code: 'xyz' });
});
