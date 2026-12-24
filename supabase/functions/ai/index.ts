// Edge Function "ai": the AI advisor. Answers signed-in users only, within a daily limit, through free
// providers whose keys never leave the server. It keeps nothing: no prompt or answer is stored or logged.
// Secrets (Supabase → Edge Functions → Secrets): CF_ACCOUNT_ID + CF_API_TOKEN (Cloudflare Workers AI)
// and/or GROQ_API_KEY. Optional: CF_MODEL, GROQ_MODEL, AI_DAILY_LIMIT (default 50), AI_DISABLED=1.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase. Setup: docs/AI_ADVISOR_SETUP.md.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import { providersFrom, runChain, validMessages } from '../_shared/ai-chain.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const env = (name: string) => Deno.env.get(name) || undefined;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: CORS });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { code: 'bad_request' });
  if (env('AI_DISABLED') === '1') return reply(503, { code: 'disabled' });

  // Who is asking: the signed-in user's own token, checked by Supabase Auth.
  const jwt = req.headers.get('authorization')?.replace(/^Bearer /, '');
  const { data: auth } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!auth.user) return reply(401, { code: 'signed_out' });

  const messages = validMessages(await req.json().catch(() => null));
  if (!messages) return reply(413, { code: 'too_much' });

  // Count the request before it goes out, so the limit holds even when a provider is slow.
  const limit = Number(env('AI_DAILY_LIMIT') ?? 50);
  const { data: used, error } = await db.rpc('ai_use', { p_user: auth.user.id, p_limit: limit });
  if (error) return reply(500, { code: 'provider_down' });
  if (used === null) return reply(429, { code: 'daily_limit', limit });

  const result = await runChain(providersFrom(env), messages, fetch);
  if (!result.ok) return reply(result.status, { code: result.code });
  return reply(200, { text: result.text, provider: result.provider, model: result.model, used, limit });
});
