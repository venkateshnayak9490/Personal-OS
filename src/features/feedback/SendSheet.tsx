import { useState } from 'react';
import { attempt, toast } from '@/app/toast';
import { Sheet } from '@/components/Sheet';
import { Button, Field, Input } from '@/components/ui';
import type { Feedback } from '@/core/domain/types';
import { sendFeedback } from '@/core/sync/feedback';

/** Shows exactly what will be sent to the app's owner, and sends it. */
export function SendSheet({ items, onClose }: { items: Feedback[]; onClose: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const ok = await attempt(async () => {
      await sendFeedback(items, name);
      return true;
    });
    setBusy(false);
    if (!ok) return;
    toast('Feedback sent. Thank you!');
    onClose();
  };
  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title="Send feedback"
      description="Only what you see here goes to the person who makes this app. Your tasks, notes and everything else stay with you."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={busy} onClick={() => void send()}>
            {busy ? 'Sending…' : 'Send'}
          </Button>
        </>
      }
    >
      <ul className="divide-line mb-4 divide-y" aria-label="What will be sent">
        {items.map((f) => (
          <li key={f.id} className="py-2.5">
            <p className="break-words whitespace-pre-line">{f.text}</p>
            <p className="text-meta text-muted mt-0.5">{f.about}</p>
          </li>
        ))}
      </ul>
      <Field label="Your name (optional)" htmlFor="feedback-name">
        <Input id="feedback-name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
    </Sheet>
  );
}
