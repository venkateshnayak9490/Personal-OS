import { describe, expect, it } from 'vitest';
import type { Habit, Note, Task } from '@/core/domain/types';
import {
  MAX_INPUT_CHARS,
  providersFrom,
  runChain,
  validMessages,
} from '../../../supabase/functions/_shared/ai-chain';
import { aiOf, askAdvisor, buildMessages, gatherContext, NO_SECTION, type ContextInput } from './advisor';

const base = { createdAt: 0, updatedAt: 0, version: 1, deviceId: 'd' };
const task = (id: string, title: string, extra: Partial<Task> = {}): Task =>
  ({ ...base, id, title, status: 'not_started', priority: 3, tags: [], order: 'a', ...extra }) as Task;
const note = (id: string, title: string, text: string, nodeId?: string): Note =>
  ({ ...base, id, title, text, nodeId, pinned: false }) as Note;

// Sections: work (root) > thesis; life (root).
const ROOT: Record<string, string> = { work: 'work', thesis: 'work', life: 'life' };
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  tasks: [],
  notes: [],
  habits: [],
  rootOf: (id) => ROOT[id],
  sectionName: (id) => ({ work: 'Work', thesis: 'Work / Thesis', life: 'Personal Life' })[id],
  today: '2026-12-10',
  ...over,
});

describe('aiOf', () => {
  it('is off, with nothing allowed, until you choose', () => {
    expect(aiOf(undefined)).toEqual({ enabled: false, areas: [] });
    expect(aiOf({ ai: { enabled: true, areas: ['work', 3] } })).toEqual({ enabled: true, areas: ['work'] });
  });
});

describe('gatherContext', () => {
  const d = input({
    tasks: [
      task('t1', 'Draft thesis intro', { nodeId: 'thesis', dueDate: '2026-12-12' }),
      task('t2', 'Book dentist', { nodeId: 'life', dueDate: '2026-12-11' }),
      task('t3', 'Old thesis idea', { nodeId: 'thesis', status: 'completed' }),
      task('t4', 'Inbox thesis thought'),
      task('t5', 'Late report', { nodeId: 'work', dueDate: '2026-12-01' }),
    ],
    notes: [
      note('n1', 'Thesis plan', 'chapters one to four', 'thesis'),
      note('n2', 'Diet', 'thesis? no', 'life'),
    ],
    habits: [{ ...base, id: 'h1', title: 'Write 500 words', nodeId: 'thesis' } as Habit],
  });

  it('sends only items from allowed areas', () => {
    const shared = gatherContext('What should I do on my thesis?', ['work'], d);
    expect(shared.map((s) => s.id)).toEqual(['t1', 't5', 'n1']);
    expect(shared.some((s) => s.id === 't2' || s.id === 'n2' || s.id === 't4')).toBe(false);
  });

  it('skips finished tasks and marks overdue ones', () => {
    const shared = gatherContext('thesis', ['work'], d);
    expect(shared.find((s) => s.id === 't3')).toBeUndefined();
    expect(shared.find((s) => s.id === 't5')?.line).toContain('(overdue)');
  });

  it('allows things with no section only when you tick Inbox', () => {
    expect(gatherContext('thesis', [NO_SECTION], d).map((s) => s.id)).toEqual(['t4']);
  });

  it('includes habits when you ask about habits', () => {
    expect(gatherContext('how are my habits', ['work'], d).map((s) => s.kind)).toContain('habit');
  });

  it('sends nothing when nothing is allowed', () => {
    expect(gatherContext('thesis', [], d)).toEqual([]);
  });
});

describe('buildMessages', () => {
  it('puts exactly the shared lines and the question in the prompt', () => {
    const [sys, user] = buildMessages(
      ' Next step? ',
      [{ kind: 'task', id: 't', line: 'Task: "A" · Work' }],
      '2026-12-10',
    );
    expect(sys!.content).toMatch(/only from the items/);
    expect(user!.content).toBe(
      'Today is 2026-12-10.\nItems the user chose to share:\n- Task: "A" · Work\n\nQuestion: Next step?',
    );
  });
});

describe('askAdvisor', () => {
  const fail = (body: unknown) => async () => ({
    data: null,
    error: { message: 'x', context: { json: async () => body } },
  });

  it('returns the answer', async () => {
    const a = await askAdvisor([], async () => ({
      data: { text: 'Do the intro.', provider: 'groq' },
      error: null,
    }));
    expect(a).toMatchObject({ text: 'Do the intro.', provider: 'groq' });
  });

  it('explains errors in plain words', async () => {
    await expect(askAdvisor([], fail({ code: 'daily_limit', limit: 50 }))).rejects.toThrow(
      /50 questions today/,
    );
    await expect(askAdvisor([], fail({ code: 'not_configured' }))).rejects.toThrow(/no AI keys/);
    await expect(askAdvisor([], fail(null))).rejects.toThrow(/online/);
  });
});

describe('the server chain (ai Edge Function)', () => {
  const ok = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }));
  const env = (vars: Record<string, string>) => (k: string) => vars[k];

  it('uses only providers whose keys are set, Cloudflare first', () => {
    expect(providersFrom(env({})).length).toBe(0);
    const both = providersFrom(env({ CF_ACCOUNT_ID: 'acc', CF_API_TOKEN: 'cf', GROQ_API_KEY: 'gq' }));
    expect(both.map((p) => p.name)).toEqual(['cloudflare', 'groq']);
    expect(both[0]!.url).toContain('/accounts/acc/ai/v1/chat/completions');
  });

  it('falls back to Groq when Cloudflare is over its limit', async () => {
    const providers = providersFrom(env({ CF_ACCOUNT_ID: 'a', CF_API_TOKEN: 'b', GROQ_API_KEY: 'c' }));
    const seen: string[] = [];
    const fetcher = (async (url: string) => {
      seen.push(url);
      return url.includes('cloudflare') ? new Response('', { status: 429 }) : ok('hi');
    }) as typeof fetch;
    expect(await runChain(providers, [{ role: 'user', content: 'q' }], fetcher)).toMatchObject({
      ok: true,
      text: 'hi',
      provider: 'groq',
    });
    expect(seen.length).toBe(2);
  });

  it('reports rate limits, outages and missing keys', async () => {
    const providers = providersFrom(env({ GROQ_API_KEY: 'c' }));
    const limited = (async () => new Response('', { status: 429 })) as unknown as typeof fetch;
    const down = (async () => new Response('', { status: 503 })) as unknown as typeof fetch;
    expect(await runChain(providers, [], limited)).toMatchObject({ ok: false, code: 'rate_limited' });
    expect(await runChain(providers, [], down)).toMatchObject({ ok: false, code: 'provider_down' });
    expect(await runChain([], [], down)).toMatchObject({ ok: false, code: 'not_configured' });
  });

  it('accepts only chat messages of a sane size', () => {
    expect(validMessages({ messages: [{ role: 'user', content: 'hi' }] })).toHaveLength(1);
    expect(validMessages({ messages: [{ role: 'tool', content: 'hi' }] })).toBeNull();
    expect(
      validMessages({ messages: [{ role: 'user', content: 'x'.repeat(MAX_INPUT_CHARS + 1) }] }),
    ).toBeNull();
    expect(validMessages(null)).toBeNull();
  });
});
