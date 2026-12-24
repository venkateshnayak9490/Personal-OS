import { noteTitle } from '@/core/repos/notes';
import { useLiveQuery } from 'dexie-react-hooks';
import { RotateCcw, Trash, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { attempt, toast } from '@/app/toast';
import { PageHeader } from '@/components/PageHeader';
import { Confirm } from '@/components/Sheet';
import { Button, EmptyState, Input, Select } from '@/components/ui';
import { db } from '@/core/db';
import { useProfile } from '@/core/hooks';
import { BackupFirst } from '@/pages/SettingsPage';
import {
  deleteForever,
  deleteManyForever,
  emptyTrash,
  listTrash,
  restoreManyFromTrash,
  retentionOf,
  type TrashEntry,
} from '@/core/repos/trash';

const KIND: Record<string, string> = {
  nodes: 'Section',
  tasks: 'Task',
  tags: 'Tag',
  pages: 'Page',
  projects: 'Project',
  milestones: 'Milestone',
  goals: 'Goal',
  habits: 'Habit',
  events: 'Event',
  messages: 'Message',
  collections: 'List',
  records: 'List item',
  meetings: 'Meeting',
  attachments: 'File',
  focusSessions: 'Focus session',
  notes: 'Note',
  journalEntries: 'Journal entry',
  thesisChapters: 'Chapter',
  writingLogs: 'Writing log',
  workoutSessions: 'Workout',
  workoutSets: 'Set',
  routines: 'Routine',
  vaultItems: 'Vault item',
  inbox: 'Idea',
  feedback: 'Feedback',
};

const daysLeft = (deletedAt: number, keep: number) =>
  Math.max(0, keep - Math.floor((Date.now() - deletedAt) / 86_400_000));

const label = (e: TrashEntry) =>
  // A journal entry is named by its day, never by its (possibly private) text.
  (e.tableName === 'journalEntries' ? `Journal, ${(e.root as { date?: string }).date}` : undefined) ??
  (e.tableName === 'vaultItems' ? 'Encrypted vault item' : undefined) ??
  (e.tableName === 'notes' ? noteTitle(e.root as unknown as { title: string; text: string }) : undefined) ??
  (e.root as { title?: string }).title ??
  (e.root as { name?: string }).name ??
  (e.root as { text?: string }).text ??
  '(untitled)';

type Asking = { kind: 'one'; e: TrashEntry } | { kind: 'selected' } | { kind: 'all' } | null;

/** Everything you deleted, to search, restore or remove for good (several at once). */
export function TrashPage() {
  // listTrash reads every trashable table, so this re-runs whenever any of them changes.
  const entries = useLiveQuery(() => listTrash(), []);
  const sections = useLiveQuery(
    async () => new Map((await db.nodes.toArray()).map((n) => [n.id, n.title])),
    [],
  );
  const keep = retentionOf(useProfile()?.settings);
  const [asking, setAsking] = useState<Asking>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [typed, setTyped] = useState('');

  const kinds = useMemo(() => [...new Set((entries ?? []).map((e) => e.tableName))], [entries]);
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase();
    return (entries ?? []).filter(
      (e) => (!kind || e.tableName === kind) && (!words || label(e).toLowerCase().includes(words)),
    );
  }, [entries, q, kind]);
  // Only what is still in the Trash and on screen counts as selected.
  const chosen = shown.filter((e) => picked.has(e.batchId));
  const allChosen = shown.length > 0 && chosen.length === shown.length;
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const restore = (list: TrashEntry[]) =>
    void attempt(async () => {
      await restoreManyFromTrash(list.map((e) => e.batchId));
      setPicked(new Set());
      toast(list.length === 1 ? `Restored “${label(list[0]!)}”` : `Restored ${list.length} items`);
    });

  const total = entries?.length ?? 0;
  const title =
    asking?.kind === 'all'
      ? `Empty the trash (${total} items)?`
      : asking?.kind === 'selected'
        ? `Delete ${chosen.length} item${chosen.length === 1 ? '' : 's'} forever?`
        : `Delete “${asking?.kind === 'one' ? label(asking.e) : ''}” forever?`;

  return (
    <>
      <PageHeader
        title="Trash"
        icon={Trash}
        subtitle={`Deleted items are kept for ${keep} days, then removed for good. Change this in Settings, Backup & data.`}
        actions={
          total > 0 ? (
            <Button
              size="sm"
              className="text-danger hover:text-danger"
              onClick={() => {
                setTyped('');
                setAsking({ kind: 'all' });
              }}
            >
              Empty trash
            </Button>
          ) : undefined
        }
      />
      {entries && total === 0 && <EmptyState icon={Trash} title="Trash is empty" />}
      {total > 0 && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Input
              type="search"
              aria-label="Search the trash"
              placeholder="Search deleted items"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="min-w-48 flex-1 md:max-w-72"
            />
            {kinds.length > 1 && (
              <Select
                aria-label="Type"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="md:w-44"
              >
                <option value="">Every type</option>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {KIND[k] ?? k}
                  </option>
                ))}
              </Select>
            )}
          </div>
          <div className="border-line-strong flex min-h-11 flex-wrap items-center gap-2 border-t py-1.5">
            <label className="text-meta text-muted flex min-h-11 items-center gap-2.5 pr-2 md:min-h-9">
              <input
                type="checkbox"
                className="accent-accent size-4"
                checked={allChosen}
                disabled={shown.length === 0}
                onChange={() => setPicked(allChosen ? new Set() : new Set(shown.map((e) => e.batchId)))}
              />
              {chosen.length ? `${chosen.length} selected` : `Select all ${shown.length}`}
            </label>
            {chosen.length > 0 && (
              <>
                <Button size="sm" onClick={() => restore(chosen)}>
                  <RotateCcw className="size-4" /> Restore selected
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger hover:text-danger"
                  onClick={() => setAsking({ kind: 'selected' })}
                >
                  Delete selected forever
                </Button>
              </>
            )}
          </div>
          {shown.length === 0 && <p className="text-muted py-6">Nothing deleted matches.</p>}
          <ul className="divide-line border-line divide-y border-t" aria-label="Deleted items">
            {shown.map((e) => {
              const from = e.nodeId ? sections?.get(e.nodeId) : undefined;
              return (
                <li key={e.batchId} className="flex items-center gap-2 py-2.5 md:gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${label(e)}`}
                    className="accent-accent size-4 shrink-0"
                    checked={picked.has(e.batchId)}
                    onChange={() => toggle(e.batchId)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium md:text-sm">{label(e)}</div>
                    <div className="text-meta text-muted">
                      {KIND[e.tableName] ?? e.tableName}
                      {from && ` in ${from}`}
                      {e.extra.nodes > 0 && ` · +${e.extra.nodes} subsection${e.extra.nodes > 1 ? 's' : ''}`}
                      {e.extra.tasks > 0 && ` · +${e.extra.tasks} task${e.extra.tasks > 1 ? 's' : ''}`}
                      {' · '}
                      {daysLeft(e.deletedAt, keep)} days left
                    </div>
                  </div>
                  <Button size="sm" onClick={() => restore([e])}>
                    <RotateCcw className="size-4" /> Restore
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete ${label(e)} forever`}
                    title="Delete forever"
                    className="hover:text-danger"
                    onClick={() => setAsking({ kind: 'one', e })}
                  >
                    <X className="size-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <Confirm
        open={asking !== null}
        onOpenChange={(o) => !o && setAsking(null)}
        title={title}
        description={
          <>
            This can’t be undone. Activity history stays, so past statistics are not affected.
            {asking?.kind === 'all' && (
              <label className="text-fg mt-3 block">
                Type {total} to confirm
                <Input
                  inputMode="numeric"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  className="mt-1.5"
                />
              </label>
            )}
            {asking?.kind !== 'one' && <BackupFirst />}
          </>
        }
        confirmLabel="Delete forever"
        confirmDisabled={asking?.kind === 'all' && typed.trim() !== String(total)}
        danger
        onConfirm={async () => {
          const a = asking;
          const list = chosen.map((e) => e.batchId);
          setAsking(null);
          await attempt(async () => {
            if (a?.kind === 'all') await emptyTrash();
            else if (a?.kind === 'selected') await deleteManyForever(list);
            else if (a?.kind === 'one') await deleteForever(a.e.batchId);
            setPicked(new Set());
          });
        }}
      />
    </>
  );
}
