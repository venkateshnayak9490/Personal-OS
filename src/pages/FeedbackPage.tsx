import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, MessageSquarePlus, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { allNavItems, isBuilt } from '@/app/nav';
import { attempt, toast } from '@/app/toast';
import { PageHeader } from '@/components/PageHeader';
import { BlockHeader, Button, EmptyState, Field, Loading, Select, Textarea } from '@/components/ui';
import { db } from '@/core/db';
import type { Feedback } from '@/core/domain/types';
import { useNodes } from '@/core/hooks';
import { addFeedback, deleteFeedback, feedbackText, setFeedbackDone, WHOLE_APP } from '@/core/repos/feedback';
import { restoreFromTrash } from '@/core/repos/trash';
import { isAppOwner } from '@/core/sync/feedback';
import { FromOthers } from '@/features/feedback/FromOthers';
import { SendSheet } from '@/features/feedback/SendSheet';
import { useSync } from '@/features/sync/SyncRunner';
import { cn } from '@/lib/cn';

/** What you'd change in the app, noted while you use it. */
export function FeedbackPage() {
  const items = useLiveQuery(
    async () =>
      (await db.feedback.toArray()).filter((f) => !f.deletedAt).sort((a, b) => b.createdAt - a.createdAt),
    [],
  );
  const nodes = useNodes();
  const [about, setAbout] = useState(WHOLE_APP);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const userId = useSync((s) => s.session?.user.id);
  // Undefined: sending isn't available (not set up, or offline), so only Copy is offered.
  const [owner, setOwner] = useState<boolean>();
  useEffect(() => {
    let live = true;
    void isAppOwner().then(
      (o) => live && setOwner(o),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [userId]);
  if (!items || !nodes) return <Loading />;
  const open = items.filter((f) => !f.done);
  const done = items.filter((f) => f.done);
  const unsent = owner === false ? open.filter((f) => !f.sentAt) : [];

  const remove = (f: Feedback) =>
    void attempt(async () => {
      const b = await deleteFeedback(f.id);
      if (b) toast('Feedback moved to Trash', () => restoreFromTrash(b));
    });
  const list = (rows: Feedback[], label: string) => (
    <ul className="divide-line divide-y" aria-label={label}>
      {rows.map((f) => (
        <li key={f.id} className="flex items-start gap-3 py-3">
          {/* The label gives phones a 44px target. */}
          <label className="-m-3 shrink-0 p-3">
            <input
              type="checkbox"
              checked={!!f.done}
              aria-label={`Done: ${f.text.slice(0, 40)}`}
              onChange={(e) => void attempt(() => setFeedbackDone(f.id, e.target.checked))}
              className="mt-0.5 block size-5 accent-[var(--fg)]"
            />
          </label>
          <div className="min-w-0 flex-1">
            <p className={cn('break-words whitespace-pre-line', f.done && 'text-muted line-through')}>
              {f.text}
            </p>
            <p className="text-meta text-muted mt-0.5">
              {f.about},{' '}
              {new Date(f.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
              {f.sentAt && ', sent'}
            </p>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete feedback: ${f.text.slice(0, 40)}`}
            title="Delete"
            className="hover:text-danger"
            onClick={() => remove(f)}
          >
            <X className="size-4" />
          </Button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader
        title="Feedback"
        subtitle={
          owner === false
            ? 'Anything that bothers you or is missing. It’s saved with your data, and sent only when you press Send.'
            : 'Anything that bothers you or is missing. It’s saved with your data and sent to no one: use Copy to share the list.'
        }
      />
      <form
        className="mb-8 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void attempt(async () => {
            await addFeedback(about, text);
            setText('');
          });
        }}
      >
        <Field label="About" htmlFor="feedback-about">
          <Select
            id="feedback-about"
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            className="sm:w-72"
          >
            <option>{WHOLE_APP}</option>
            <optgroup label="Pages">
              {allNavItems()
                .filter(isBuilt)
                .map((n) => (
                  <option key={n.key}>{n.title}</option>
                ))}
            </optgroup>
            <optgroup label="Your sections">
              {nodes.map((n) => (
                <option key={n.id}>{n.title}</option>
              ))}
            </optgroup>
          </Select>
        </Field>
        <Field label="What would you change?" htmlFor="feedback-text">
          <Textarea
            id="feedback-text"
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="primary" disabled={!text.trim()}>
          Save feedback
        </Button>
      </form>

      <BlockHeader
        title="To change"
        count={open.length}
        action={
          <>
            {open.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void attempt(async () => {
                    await navigator.clipboard.writeText(feedbackText(open));
                    toast('Feedback copied');
                  })
                }
              >
                <Copy className="size-4" /> Copy
              </Button>
            )}
            {unsent.length > 0 && (
              <Button size="sm" onClick={() => setSending(true)}>
                <Send className="size-4" /> Send
              </Button>
            )}
          </>
        }
      />
      {open.length ? (
        list(open, 'To change')
      ) : (
        <EmptyState icon={MessageSquarePlus} title="Nothing noted yet" compact>
          Write things down as you notice them.
        </EmptyState>
      )}
      {done.length > 0 && (
        <div className="mt-8">
          <BlockHeader title="Done" count={done.length} />
          {list(done, 'Done')}
        </div>
      )}
      {owner && <FromOthers />}
      {sending && <SendSheet items={unsent} onClose={() => setSending(false)} />}
    </>
  );
}
