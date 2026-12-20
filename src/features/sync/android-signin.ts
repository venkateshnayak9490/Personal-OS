import { App } from '@capacitor/app';
import { useEffect } from 'react';
import { attempt, toast } from '@/app/toast';
import { supabase } from '@/core/sync/supabase';
import { isAndroidApp } from '@/lib/platform';

/** Where the sign-in email's link sends the Android app. Must be in Supabase's allowed Redirect URLs. */
export const ANDROID_SIGNIN_URL = 'app.personalos.mobile://signin';

/** The sign-in code a link carries, or the server's error. Null for links that aren't sign-in. */
export function signinCode(link: string): { code: string } | { error: string } | null {
  if (!link.startsWith(ANDROID_SIGNIN_URL)) return null;
  const u = new URL(link);
  const p = new URLSearchParams(`${u.search.slice(1)}&${u.hash.slice(1)}`);
  const code = p.get('code');
  if (code) return { code };
  return { error: p.get('error_description') ?? 'That sign-in link didn’t work. Send a new one.' };
}

/** Android: tapping the sign-in link in the email opens the app, which finishes signing in. */
export function useAndroidSignIn(): void {
  useEffect(() => {
    if (!isAndroidApp || !supabase) return;
    const open = (link: string) => {
      const r = signinCode(link);
      if (!r) return;
      void attempt(async () => {
        if ('error' in r) throw new Error(r.error);
        const { error } = await supabase!.auth.exchangeCodeForSession(r.code);
        if (error) throw new Error(error.message);
        toast('Signed in');
      });
    };
    void App.getLaunchUrl().then((l) => l && open(l.url)); // the link started the app
    const handle = App.addListener('appUrlOpen', (e) => open(e.url)); // the app was already open
    return () => void handle.then((h) => h.remove());
  }, []);
}
