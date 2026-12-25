import { Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { attempt, toast } from '@/app/toast';
import { Confirm } from '@/components/Sheet';
import { BlockHeader, Button } from '@/components/ui';
import { deleteReceived, receivedFeedback, type SentFeedback } from '@/core/sync/feedback';

const who = (f: SentFeedback) => f.name || 'No name given';

/** For the app's owner: what other people sent. It lives on the server, not in this device's data. */
export function FromOthers() {
  const [items, setItems] = useState<SentFeedback[]>();
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<SentFeedback>();
  useEffect(() => {
    void receivedFeedback().then(setItems, (e: Error) => setError(e.message));
  }, []);

  return (
    <section aria-labelledby="from-others-heading" className="mt-8">
      <BlockHeader
        id="from-others-heading"
        title="From others"
        count={items?.length}
        action={
          !!items?.length && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="Copy feedback from others"
              onClick={() =>
                void attempt(async () => {
                  await navigator.clipboard.writeText(
                    items.map((f) => `- ${f.about}: ${f.body} (${who(f)})`).join('\n'),
                  );
                  toast('Feedback copied');
                })
              }
            >
              <Copy className="size-4" /> Copy
            </Button>
          )
        }
      />
      {error ? (
        <p className="text-danger py-2.5 text-sm">Couldn’t load it: {error}</p>
      ) : !items ? (
        <p className="text-muted py-2.5 text-sm">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-muted py-2.5 text-sm">
          Nothing yet. What people send from their Feedback page shows here, only to you.
        </p>
      ) : (
        <ul className="divide-line divide-y" aria-label="From others">
          {items.map((f) => (
            <li key={f.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words whitespace-pre-line">{f.body}</p>
                <p className="text-meta text-muted mt-0.5">
                  {who(f)}, {f.about},{' '}
                  {new Date(f.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </p>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete feedback from ${who(f)}: ${f.body.slice(0, 40)}`}
                title="Delete"
                className="hover:text-danger"
                onClick={() => setDeleting(f)}
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Confirm
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title="Delete this feedback?"
        description="It’s deleted for good: it doesn’t go to Trash."
        confirmLabel="Delete"
        danger
        onConfirm={() =>
          void attempt(async () => {
            const id = deleting!.id;
            await deleteReceived(id);
            setItems((xs) => xs?.filter((x) => x.id !== id));
          })
        }
      />
    </section>
  );
}
