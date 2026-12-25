import type { Feedback } from '@/core/domain/types';
import { patch } from '@/core/repos/write';
import { supabase } from './supabase';

/** Feedback someone sent to the app's owner (supabase/migrations/20261225000000_feedback.sql). */
export interface SentFeedback {
  id: string;
  name: string | null;
  about: string;
  body: string;
  created_at: string;
}

const TABLE = 'app_feedback';

/** Whether this account owns the app; undefined when sending isn't set up or can't be reached. */
export async function isAppOwner(): Promise<boolean | undefined> {
  const { data, error } = (await supabase?.rpc('is_app_owner')) ?? {};
  return error || typeof data !== 'boolean' ? undefined : data;
}

/** Send these items, and nothing else, to the app's owner. */
export async function sendFeedback(items: Feedback[], name: string) {
  for (const f of items) {
    const { error } = await supabase!
      .from(TABLE)
      .insert({ id: f.id, name: name.trim() || null, about: f.about.slice(0, 200), body: f.text });
    // Unique violation: an earlier try got through before the answer came back.
    if (error && error.code !== '23505') throw new Error(`Not sent: ${error.message}`);
    await patch<Feedback>('feedback', f.id, { sentAt: Date.now() });
  }
}

// shortcut: the newest 500 only, add paging if more ever wait at once.
export async function receivedFeedback(): Promise<SentFeedback[]> {
  const { data, error } = await supabase!
    .from(TABLE)
    .select('id,name,about,body,created_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteReceived(id: string) {
  const { error } = await supabase!.from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
