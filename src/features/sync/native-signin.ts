import { App } from '@capacitor/app';
import { getCurrent, onOpenUrl } from '@tauri-apps/plugin-deep-link';
import { useEffect } from 'react';
import { attempt, toast } from '@/app/toast';
import { supabase } from '@/core/sync/supabase';
import { isAndroidApp, isDesktopApp, isNativeApp } from '@/lib/platform';

/**
 * Where the sign-in email's link sends the installed apps, which register these addresses.
 * Each must be in Supabase's allowed Redirect URLs, or the link opens the website instead.
 */
const SIGNIN_URLS = ['app.personalos.mobile://signin', 'app.personalos.desktop://signin'];
export const SIGNIN_URL = SIGNIN_URLS[isAndroidApp ? 0 : 1]!;

/** The sign-in code a link carries, or the server's error. Null for links that aren't sign-in. */
export function signinCode(link: string): { code: string } | { error: string } | null {
  if (!SIGNIN_URLS.some((u) => link.startsWith(u))) return null;
  const u = new URL(link);
  const p = new URLSearchParams(`${u.search.slice(1)}&${u.hash.slice(1)}`);
  const code = p.get('code');
  if (code) return { code };
  return { error: p.get('error_description') ?? 'That sign-in link didn’t work. Send a new one.' };
}

/** Phone and desktop app: the sign-in link in the email opens the app, which finishes signing in. */
export function useNativeSignIn(): void {
  useEffect(() => {
    if (!isNativeApp || !supabase) return;
    const open = (link: string) => {
      const r = signinCode(link);
      if (!r) return;
      void attempt(async () => {
        if ('error' in r) throw new Error(r.error);
        const { error } = await supabase!.auth.exchangeCodeForSession(r.code);
        // PKCE: only the app that asked for the email holds the secret that redeems its link.
        if (error?.name === 'AuthPKCECodeVerifierMissingError')
          throw new Error('That sign-in link was sent from somewhere else. Send a new one from this app.');
        if (error) throw new Error(error.message);
        toast('Signed in');
      });
    };
    if (isDesktopApp) {
      void getCurrent().then((urls) => urls?.forEach(open)); // the link started the app
      const off = onOpenUrl((urls) => urls.forEach(open)); // the app was already running
      return () => void off.then((f) => f());
    }
    void App.getLaunchUrl().then((l) => l && open(l.url)); // the link started the app
    const handle = App.addListener('appUrlOpen', (e) => open(e.url)); // the app was already open
    return () => void handle.then((h) => h.remove());
  }, []);
}
