import { Check, Lightbulb, ListTodo, StickyNote } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { attempt, Toaster } from '@/app/toast';
import { Button, Segmented, Textarea } from '@/components/ui';
import { captureIdea } from '@/core/repos/inbox';
import { createNoteFromText } from '@/core/repos/notes';
import { TaskComposer } from '@/features/tasks/TaskComposer';
import { closeCapture, linkCaptureManifest, shrinkToCapture } from './capture-window';

type Kind = 'task' | 'note' | 'idea';
const KINDS = [
  { value: 'task', label: 'Task', icon: ListTodo },
  { value: 'note', label: 'Note', icon: StickyNote },
  { value: 'idea', label: 'Idea', icon: Lightbulb },
] as const;
const kindOf = (v: string | null): Kind => (v === 'note' || v === 'idea' ? v : 'task');
const CLOSE_AFTER_MS = 800;

/** One box for a note or an idea. Ideas save on Enter; notes take several lines and save on Ctrl+Enter. */
function TextCapture({ kind, onSaved }: { kind: 'note' | 'idea'; onSaved: (where: string) => void }) {
  const [text, setText] = useState('');
  const idea = kind === 'idea';
  const save = async () => {
    if (!text.trim()) return;
    const ok = await attempt<unknown>(() =>
      idea ? captureIdea(text.trim()) : createNoteFromText(text.trim()),
    );
    if (!ok) return;
    setText('');
    onSaved(idea ? 'Saved to the Inbox' : 'Saved to Notes');
  };
  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Textarea
        autoFocus
        aria-label={idea ? 'Idea or link' : 'Note'}
        placeholder={idea ? 'An idea or a link, sorted later in the Inbox' : 'First line is the title'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          const send = idea
            ? e.key === 'Enter' && !e.shiftKey
            : e.key === 'Enter' && (e.ctrlKey || e.metaKey);
          if (send) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        className="min-h-0 flex-1 resize-none"
      />
      <div className="flex items-center gap-3">
        <span className="text-meta text-muted mr-auto">
          {idea ? 'Enter saves, Shift+Enter for a new line' : 'Ctrl+Enter saves'} · Esc closes
        </span>
        <Button type="submit" variant="primary" disabled={!text.trim()}>
          Save
        </Button>
      </div>
    </form>
  );
}

/**
 * Quick capture, opened by a desktop hotkey even when the app is closed (scripts/quick-capture-hotkeys.ps1).
 * It runs as its own small app, Personal OS Capture (see capture-window.ts).
 * A small window with one box; it saves, says where the item went, and closes. Nothing else is shown.
 */
export function CapturePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const kind = kindOf(params.get('kind'));
  const [saved, setSaved] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const unlink = linkCaptureManifest();
    shrinkToCapture();
    document.title = 'Quick capture · Personal OS';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeCapture()) navigate('/', { replace: true });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlink();
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer.current);
    };
  }, [navigate]);

  const done = (where: string) => {
    setSaved(where);
    // The task box says where it went itself. Long enough to read; in a browser tab (can't close) the box stays for the next one.
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => closeCapture() || setSaved(''), CLOSE_AFTER_MS);
  };

  return (
    <main className="bg-bg flex h-dvh flex-col gap-3 p-4">
      <h1 className="sr-only">Quick capture</h1>
      <Segmented
        label="What to capture"
        as="tabs"
        options={KINDS}
        value={kind}
        onChange={(k) => {
          setSaved('');
          setParams({ kind: k }, { replace: true });
        }}
      />
      {kind === 'task' ? (
        <TaskComposer key="task" variant="sheet" autoFocus onAdded={() => done('')} />
      ) : (
        <TextCapture key={kind} kind={kind} onSaved={done} />
      )}
      <p role="status" className="text-meta text-success flex min-h-5 items-center gap-1.5">
        {saved && (
          <>
            <Check aria-hidden className="size-4" /> {saved}
          </>
        )}
      </p>
      <Toaster />
    </main>
  );
}
