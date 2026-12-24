// The AI advisor's provider chain, kept free of Deno APIs so the app's tests can run it with a fake fetch.
// Free tiers only: Cloudflare Workers AI first, Groq when Cloudflare is over its limit or down.

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface Provider {
  name: 'cloudflare' | 'groq';
  url: string;
  key: string;
  model: string;
}

export type ChainResult =
  | { ok: true; text: string; provider: Provider['name']; model: string }
  | { ok: false; status: number; code: 'not_configured' | 'rate_limited' | 'provider_down' | 'bad_request' };

/** The text has to fit: the browser picks slices, but a broken client mustn't send a whole database. */
export const MAX_INPUT_CHARS = 40_000;
const MAX_TOKENS = 1024;

/** Providers that have their secrets set, in the order they're tried. */
export function providersFrom(env: (name: string) => string | undefined): Provider[] {
  const out: Provider[] = [];
  const account = env('CF_ACCOUNT_ID');
  const token = env('CF_API_TOKEN');
  if (account && token)
    out.push({
      name: 'cloudflare',
      url: `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`,
      key: token,
      model: env('CF_MODEL') ?? '@cf/zai-org/glm-4.7-flash',
    });
  const groq = env('GROQ_API_KEY');
  if (groq)
    out.push({
      name: 'groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: groq,
      model: env('GROQ_MODEL') ?? 'openai/gpt-oss-120b',
    });
  return out;
}

/** Checks the request body: only chat messages, only so much text. */
export function validMessages(body: unknown): ChatMessage[] | null {
  const msgs = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(msgs) || msgs.length === 0 || msgs.length > 20) return null;
  let total = 0;
  for (const m of msgs) {
    const { role, content } = (m ?? {}) as Partial<ChatMessage>;
    if (!['system', 'user', 'assistant'].includes(role as string) || typeof content !== 'string') return null;
    total += content.length;
  }
  return total <= MAX_INPUT_CHARS ? (msgs as ChatMessage[]) : null;
}

/** Try each provider in turn; move on when one is over its limit or down, stop on anything else. */
export async function runChain(
  providers: Provider[],
  messages: ChatMessage[],
  fetcher: typeof fetch,
): Promise<ChainResult> {
  if (!providers.length) return { ok: false, status: 503, code: 'not_configured' };
  let limited = false;
  for (const p of providers) {
    let res: Response;
    try {
      res = await fetcher(p.url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: p.model, messages, max_tokens: MAX_TOKENS, temperature: 0.3 }),
      });
    } catch {
      continue; // network trouble: next provider
    }
    if (res.status === 429) {
      limited = true;
      continue;
    }
    if (res.status >= 500) continue;
    if (!res.ok) return { ok: false, status: 400, code: 'bad_request' };
    const data = (await res.json().catch(() => null)) as {
      choices?: { message?: { content?: string } }[];
    } | null;
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) continue;
    return { ok: true, text, provider: p.name, model: p.model };
  }
  return limited
    ? { ok: false, status: 429, code: 'rate_limited' }
    : { ok: false, status: 502, code: 'provider_down' };
}
