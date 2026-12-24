import type { Habit, Note, Task } from '@/core/domain/types';
import { isClosed } from '@/core/domain/tasks';

/**
 * The advisor, an advisor on free AI providers. Your data stays on this device: for each question the
 * app picks a few items from the areas you allowed, shows you exactly what will be sent, and sends
 * only that, through the "ai" Edge Function (the keys live there). Journal and Vault are never sent.
 */

/** Pseudo-area for things with no section (Inbox tasks, loose notes). */
export const NO_SECTION = 'inbox';

export interface AiSettings {
  enabled: boolean;
  /** Top-level sections (and NO_SECTION) whose items may be sent. Nothing is allowed until you tick it. */
  areas: string[];
}

export function aiOf(settings?: Record<string, unknown>): AiSettings {
  const a = settings?.ai as Partial<AiSettings> | undefined;
  return {
    enabled: a?.enabled === true,
    areas: Array.isArray(a?.areas) ? a.areas.filter((x) => typeof x === 'string') : [],
  };
}

export interface Shared {
  kind: 'task' | 'note' | 'habit';
  id: string;
  /** Exactly the line sent to the provider. */
  line: string;
}

const STOP = new Set([
  'the',
  'and',
  'for',
  'what',
  'which',
  'with',
  'should',
  'how',
  'can',
  'does',
  'have',
  'this',
  'that',
  'about',
  'from',
  'are',
  'was',
  'you',
  'your',
  'today',
  'tomorrow',
  'week',
]);
const MAX_TASKS = 40;
const MAX_NOTES = 8;
const MAX_HABITS = 15;
const MAX_CHARS = 8_000;
const SNIPPET = 300;

export interface ContextInput {
  tasks: Task[];
  notes: Note[];
  habits: Habit[];
  /** Top-level section of a section id (undefined when it no longer exists). */
  rootOf: (nodeId: string) => string | undefined;
  /** "Work / Thesis" for a section id. */
  sectionName: (nodeId: string) => string | undefined;
  today: string;
}

/** The slice of your data a question needs, from allowed areas only. Pure, so what's shown is what's sent. */
export function gatherContext(question: string, allowed: readonly string[], d: ContextInput): Shared[] {
  const ok = new Set(allowed);
  const area = (nodeId?: string) => (nodeId ? d.rootOf(nodeId) : NO_SECTION);
  const allowedHere = (nodeId?: string) => {
    const a = area(nodeId);
    return a !== undefined && ok.has(a);
  };
  const where = (nodeId?: string) => (nodeId ? (d.sectionName(nodeId) ?? 'a section') : 'Inbox');
  const words = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter(
    (w) => !STOP.has(w),
  );
  const hits = (...texts: (string | undefined)[]) => {
    const t = texts.join(' ').toLowerCase();
    return words.filter((w) => t.includes(w)).length;
  };
  const soon = (() => {
    const [y, m, day] = d.today.split('-').map(Number) as [number, number, number];
    const t = new Date(y, m - 1, day + 7);
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  })();

  // Open tasks: anything matching the question, plus what is overdue or due within a week.
  const tasks = d.tasks
    .filter((t) => !t.deletedAt && !t.parentTaskId && !isClosed(t.status) && allowedHere(t.nodeId))
    .map((t) => ({ t, score: hits(t.title, t.description) * 2 + (t.dueDate && t.dueDate <= soon ? 1 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.t.dueDate ?? '9').localeCompare(b.t.dueDate ?? '9'))
    .slice(0, MAX_TASKS)
    .map(({ t }): Shared => ({
      kind: 'task',
      id: t.id,
      line: [
        `Task: "${t.title}"`,
        where(t.nodeId),
        t.dueDate
          ? `due ${t.dueDate}${t.dueTime ? ` ${t.dueTime}` : ''}${t.dueDate < d.today ? ' (overdue)' : ''}`
          : 'no due date',
        t.priority < 4 ? `P${t.priority}` : '',
        t.status === 'in_progress' ? 'in progress' : '',
      ]
        .filter(Boolean)
        .join(' · '),
    }));

  const notes = d.notes
    .filter((n) => !n.deletedAt && allowedHere(n.nodeId) && hits(n.title, n.text) > 0)
    .slice(0, MAX_NOTES)
    .map((n): Shared => ({
      kind: 'note',
      id: n.id,
      line: `Note: "${n.title || n.text.slice(0, 60)}" · ${where(n.nodeId)}: ${n.text.replace(/\s+/g, ' ').slice(0, SNIPPET)}`,
    }));

  const askedHabits = words.some((w) => w.startsWith('habit') || w.startsWith('routine'));
  const habits = d.habits
    .filter((h) => !h.deletedAt && allowedHere(h.nodeId) && (askedHabits || hits(h.title) > 0))
    .slice(0, MAX_HABITS)
    .map((h): Shared => ({ kind: 'habit', id: h.id, line: `Habit: "${h.title}" · ${where(h.nodeId)}` }));

  const out: Shared[] = [];
  let chars = 0;
  for (const s of [...tasks, ...habits, ...notes]) {
    if (chars + s.line.length > MAX_CHARS) break;
    out.push(s);
    chars += s.line.length;
  }
  return out;
}

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

const SYSTEM = [
  'You are a calm advisor inside the user’s Personal OS, a planner for tasks, habits and notes.',
  'Answer only from the items you are given. If they don’t hold the answer, say so plainly.',
  'Never invent tasks, dates or numbers, and never claim something was done unless an item says so.',
  'Name items exactly as written. Be brief: a few sentences or a short list.',
].join(' ');

export function buildMessages(question: string, shared: Shared[], today: string): ChatMessage[] {
  const items = shared.length ? shared.map((s) => `- ${s.line}`).join('\n') : '(no items were shared)';
  return [
    { role: 'system', content: SYSTEM },
    {
      role: 'user',
      content: `Today is ${today}.\nItems the user chose to share:\n${items}\n\nQuestion: ${question.trim()}`,
    },
  ];
}

export interface AdvisorAnswer {
  text: string;
  provider: string;
  used?: number;
  limit?: number;
}

/** What calling the Edge Function looks like (supabase.functions.invoke, or a fake in tests). */
export type Invoke = (body: { messages: ChatMessage[] }) => Promise<{
  data: unknown;
  error: { message: string; context?: { json: () => Promise<unknown> } } | null;
}>;

const PLAIN: Record<string, string> = {
  signed_out: 'Sign in first (Settings, Data & sync): the advisor only answers your own account.',
  rate_limited: 'The free AI services are busy or over their own limit. Try again later.',
  provider_down: 'The AI service didn’t answer. Try again in a minute.',
  not_configured: 'The advisor isn’t set up on the server yet: it has no AI keys.',
  disabled: 'The advisor is switched off on the server.',
  too_much: 'That’s too much to send at once. Ask about something narrower.',
  bad_request: 'The AI service turned the question down. Try asking it differently.',
};

export async function askAdvisor(messages: ChatMessage[], invoke: Invoke): Promise<AdvisorAnswer> {
  const { data, error } = await invoke({ messages });
  if (error) {
    const body = (await error.context?.json().catch(() => null)) as { code?: string; limit?: number } | null;
    if (body?.code === 'daily_limit')
      throw new Error(`You’ve asked ${body.limit} questions today. The limit resets tomorrow.`);
    throw new Error(PLAIN[body?.code ?? ''] ?? 'Couldn’t reach the advisor. Are you online?');
  }
  const a = data as Partial<AdvisorAnswer> | null;
  if (!a?.text) throw new Error(PLAIN.provider_down);
  return { text: a.text, provider: a.provider ?? 'unknown', used: a.used, limit: a.limit };
}
