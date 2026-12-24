import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Badge, Button, Textarea } from '@/components/ui';
import {
  aiOf,
  askAdvisor,
  buildMessages,
  gatherContext,
  type Invoke,
  type AdvisorAnswer,
  type Shared,
} from '@/core/ai/advisor';
import { toLocalDate } from '@/core/domain/tasks';
import { useAllTasks, useHabits, useNotes, useProfile } from '@/core/hooks';
import { supabase } from '@/core/sync/supabase';
import { useNodeTree } from '@/features/structure/use-tree';
import { useSync } from '@/features/sync/SyncRunner';

const invoke: Invoke = (body) => supabase!.functions.invoke('ai', { body }) as ReturnType<Invoke>;
const PROVIDER: Record<string, string> = { cloudflare: 'Cloudflare Workers AI', groq: 'Groq' };

function SharedList({ items }: { items: Shared[] }) {
  if (!items.length) return <p className="text-muted mt-1">Nothing but your question.</p>;
  return (
    <ul className="text-muted mt-1 space-y-1">
      {items.map((s) => (
        <li key={`${s.kind}-${s.id}`} className="break-words">
          {s.line}
        </li>
      ))}
    </ul>
  );
}

/** The advisor: ask a question about your plans. You see every item before it is sent, and nothing is saved. */
export function AdvisorPage() {
  const ai = aiOf(useProfile()?.settings);
  const session = useSync((s) => s.session);
  const tasks = useAllTasks();
  const notes = useNotes();
  const habits = useHabits();
  const tree = useNodeTree();
  const [today] = useState(() => toLocalDate(Date.now()));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState<(AdvisorAnswer & { shared: Shared[]; question: string }) | null>(null);

  const shared = useMemo(
    () =>
      q.trim() && tree
        ? gatherContext(q, ai.areas, {
            tasks: tasks ?? [],
            notes: notes ?? [],
            habits: habits ?? [],
            rootOf: (id) => tree.path(id)[0]?.id,
            sectionName: (id) =>
              tree
                .path(id)
                .map((n) => n.title)
                .join(' / ') || undefined,
            today,
          })
        : [],
    [q, ai.areas, tasks, notes, habits, tree, today],
  );

  if (!ai.enabled)
    return (
      <div className="max-w-xl space-y-3 pb-4">
        <PageHeader title="AI advisor" icon={Sparkles} />
        <p>
          The advisor runs on free AI services. It is off until you turn it on and choose which areas it may
          read.
        </p>
        <Link to="/settings/ai" className="text-accent underline-offset-2 hover:underline">
          Settings, AI advisor
        </Link>
      </div>
    );

  const ask = async () => {
    setBusy(true);
    setError('');
    try {
      const a = await askAdvisor(buildMessages(q, shared, today), invoke);
      setAnswer({ ...a, shared, question: q.trim() });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const blocked = !supabase
    ? 'Sync isn’t set up in this copy of the app.'
    : !session
      ? 'Sign in first (Settings, Data & sync).'
      : '';

  return (
    <div className="max-w-xl space-y-4 pb-4">
      <PageHeader title="AI advisor" icon={Sparkles} />
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim() && !busy && !blocked) void ask();
        }}
      >
        <Textarea
          aria-label="Your question"
          placeholder="What should I do first this week? What’s left on my thesis?"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
          }}
          className="min-h-20"
        />
        <details className="text-meta" open={shared.length > 0}>
          <summary className="cursor-pointer select-none">
            What will be sent: your question
            {shared.length ? ` and ${shared.length} item${shared.length === 1 ? '' : 's'}` : ''}
          </summary>
          {ai.areas.length === 0 && (
            <p className="mt-1">
              No areas are allowed yet, so the advisor sees only your question.{' '}
              <Link to="/settings/ai" className="text-accent underline-offset-2 hover:underline">
                Choose areas
              </Link>
            </p>
          )}
          {q.trim() && <SharedList items={shared} />}
        </details>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={!q.trim() || busy || !!blocked}>
            <Sparkles className="size-4" /> {busy ? 'Asking…' : 'Ask'}
          </Button>
          {blocked && <span className="text-meta text-muted">{blocked}</span>}
        </div>
      </form>
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      {answer && (
        <section aria-label="The advisor’s answer" className="border-line space-y-2 border-t pt-4">
          <div className="text-meta text-muted flex flex-wrap items-center gap-2">
            <Badge>AI</Badge>
            <span>“{answer.question}”</span>
          </div>
          <p className="leading-relaxed whitespace-pre-line">{answer.text}</p>
          <p className="text-meta text-muted">
            Answered by {PROVIDER[answer.provider] ?? answer.provider}
            {answer.limit ? ` · ${answer.used} of ${answer.limit} questions today` : ''}. Not saved anywhere.
          </p>
          <details className="text-meta">
            <summary className="cursor-pointer select-none">What was shared</summary>
            <SharedList items={answer.shared} />
          </details>
        </section>
      )}
    </div>
  );
}
