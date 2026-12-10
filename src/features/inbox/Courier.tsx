import { useLiveQuery } from 'dexie-react-hooks';
import { FileText, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { attempt, toast } from '@/app/toast';
import { BlockHeader, Button, Input } from '@/components/ui';
import { db } from '@/core/db';
import { parsePaperId } from '@/core/domain/papers';
import type { InboxItem } from '@/core/domain/types';
import { useNotes } from '@/core/hooks';
import { captureIdea, deleteIdea, isOpen, turnInto, type InboxTarget } from '@/core/repos/inbox';
import { noteTitle } from '@/core/repos/notes';
import { restoreFromTrash } from '@/core/repos/trash';

/** The Courier: ideas and links caught without filing them, plus notes that aren't in a section yet. */
export function Courier() {
  const navigate = useNavigate();
  const ideas = useLiveQuery(
    async () => (await db.inbox.toArray()).filter(isOpen).sort((a, b) => b.createdAt - a.createdAt),
    [],
  );
  const loose = (useNotes() ?? []).filter((n) => !n.nodeId && !n.projectId);
  const [text, setText] = useState('');

  const save = () =>
    void attempt(async () => {
      await captureIdea(text);
      setText('');
    });
  const make = (i: InboxItem, into: InboxTarget) =>
    void attempt(async () => {
      const ref = await turnInto(i, into);
      if (into === 'note') navigate(`/notes/${ref.id}`);
      else toast(into === 'task' ? 'Now a task, below' : 'Added to Papers');
    });
  const remove = (i: InboxItem) =>
    void attempt(async () => {
      const b = await deleteIdea(i.id);
      if (b) toast('Idea moved to Trash', () => restoreFromTrash(b));
    });

  return (
    <>
      <section aria-labelledby="ideas-heading" className="mb-8">
        <BlockHeader title="Ideas & links" id="ideas-heading" count={ideas?.length} />
        <form
          className="mb-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) save();
          }}
        >
          <Input
            aria-label="New idea or link"
            placeholder="Jot an idea or paste a link. Sort it later."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={!text.trim()}>
            Save
          </Button>
        </form>
        {ideas && ideas.length === 0 && (
          <p className="text-muted text-sm">
            Nothing waiting. Ideas you catch here (or with /idea in Ctrl+K) stay until you sort them.
          </p>
        )}
        <ul className="divide-line divide-y" aria-label="Ideas and links">
          {ideas?.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1 basis-60">
                {i.url ? (
                  <a
                    href={i.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent break-words underline-offset-2 hover:underline"
                  >
                    {i.text}
                  </a>
                ) : (
                  <span className="break-words whitespace-pre-line">{i.text}</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => make(i, 'task')}>
                  Task
                </Button>
                <Button size="sm" variant="ghost" onClick={() => make(i, 'note')}>
                  Note
                </Button>
                {(i.url || parsePaperId(i.text)) && (
                  <Button size="sm" variant="ghost" onClick={() => make(i, 'paper')}>
                    Paper
                  </Button>
                )}
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Delete idea: ${i.text.slice(0, 40)}`}
                  title="Delete"
                  className="hover:text-danger"
                  onClick={() => remove(i)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {loose.length > 0 && (
        <section aria-labelledby="loose-notes-heading" className="mb-8">
          <BlockHeader title="Notes not in a section" id="loose-notes-heading" count={loose.length} />
          <ul className="divide-line divide-y">
            {loose.map((n) => (
              <li key={n.id}>
                <Link
                  to={`/notes/${n.id}`}
                  className="flex min-h-11 items-center gap-2.5 py-2 hover:underline"
                >
                  <FileText aria-hidden className="text-muted size-4 shrink-0" />
                  <span className="truncate">{noteTitle(n)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
