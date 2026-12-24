import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  CalendarDays,
  CircleCheck,
  CornerDownLeft,
  FileText,
  History,
  Lightbulb,
  NotebookPen,
  Plus,
  Repeat,
  Search,
  StickyNote,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { db } from '@/core/db';
import { useAllTasks, useCollections, useJournal, useMeetings, useNotes, useRecords } from '@/core/hooks';
import { commandsMatching, parseCommand, type CommandName } from '@/core/domain/command';
import { addPaper, papersList } from '@/core/repos/collections';
import { createEvent } from '@/core/repos/events';
import { captureIdea } from '@/core/repos/inbox';
import { createMeeting } from '@/core/repos/meetings';
import { createNote } from '@/core/repos/notes';
import { createHabit } from '@/core/repos/plans';
import { noteTitle } from '@/core/repos/notes';
import { parseCapture } from '@/core/domain/capture';
import { isClosed, toLocalDate } from '@/core/domain/tasks';
import { listPath } from '@/features/collections/ListsSection';
import { meetingPath } from '@/features/meetings/MeetingsSection';
import { useNodeTree } from '@/features/structure/use-tree';
import { addCapturedTask } from '@/features/tasks/actions';
import { Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { NodeIcon } from '@/lib/NodeIcon';
import { colorFor } from '@/lib/palette';
import { allNavItems, isBuilt, nodePath, SETTINGS_NAV, TRASH_NAV } from './nav';
import { attempt, toast } from './toast';
import { useUIStore, type RecentItem } from './ui-store';

interface Item {
  id: string;
  group: string;
  label: string;
  detail?: string;
  icon?: LucideIcon;
  nodeIcon?: { name?: string; className: string };
  muted?: boolean;
  /** Keep the palette open after running (picking a command fills the box). */
  keep?: boolean;
  /** Remembered under Recent when run. */
  recent?: RecentItem;
  run: () => void | Promise<void>;
}

const COMMAND_ICON: Record<CommandName, LucideIcon> = {
  task: CircleCheck,
  note: StickyNote,
  paper: BookOpen,
  habit: Repeat,
  event: CalendarDays,
  meeting: Users,
  diary: NotebookPen,
  idea: Lightbulb,
};
/** Commands whose result can belong to a section: these show the "Save to" picker. */
const SECTIONED: ReadonlySet<CommandName> = new Set(['task', 'note', 'habit', 'event', 'meeting']);

/** "2026-12-09" + optional "15:00" as epoch ms, local time. */
const at = (date: string, time = '00:00') => new Date(`${date}T${time}`).getTime();
const now = () => Date.now();

const MAX_PER_GROUP = 8;

function snippet(text: string, q: string): string {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return text.slice(0, 80);
  const start = Math.max(0, i - 30);
  return `${start > 0 ? '…' : ''}${text.slice(start, i + q.length + 50).replace(/\s+/g, ' ')}…`;
}

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const tasks = useAllTasks();
  const tree = useNodeTree();
  const pages = useLiveQuery(async () => (await db.pages.toArray()).filter((p) => !p.deletedAt), []);
  const lists = useCollections();
  const records = useRecords();
  const meetings = useMeetings();
  const notes = useNotes();
  const journal = useJournal();
  const ctx = useUIStore((s) => s.composerContext);
  const openTask = useUIStore((s) => s.setEditingTaskId);
  const openNodeDialog = useUIStore((s) => s.setNodeDialog);
  const recent = useUIStore((s) => s.recent);
  const addRecent = useUIStore((s) => s.addRecent);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  /** "Save to" chosen by hand; undefined follows @section, then the page you're on. */
  const [saveTo, setSaveTo] = useState<string>();
  // The palette lives only while open, so today is read once.
  const [today] = useState(() => toLocalDate(Date.now()));
  const q = query.trim().toLowerCase();
  const cmd = parseCommand(query);
  const slash = cmd?.chosen ? cmd.command : undefined;
  const parsedRest = useMemo(
    () => parseCapture(slash ? (cmd?.rest ?? '') : query, new Date(), tree?.nodes ?? []),
    [slash, cmd?.rest, query, tree],
  );
  // '' in the picker means no section on purpose.
  const target = (saveTo ?? parsedRest.nodeId ?? ctx.nodeId) || undefined;

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => navigate(path);
    const nav: Item[] = [
      // Every screen that works (also Reviews, Analytics, Notes, Journal, Vault).
      ...allNavItems()
        .filter((n) => isBuilt(n) || n === SETTINGS_NAV || n === TRASH_NAV)
        .map((n) => ({
          id: `nav-${n.key}`,
          group: 'Go to',
          label: n.title,
          icon: n.icon,
          run: go(n.path),
        })),
      {
        id: 'nav-structure',
        group: 'Go to',
        label: 'Edit sections',
        icon: Search,
        run: go('/settings/sections'),
      },
      { id: 'nav-tags', group: 'Go to', label: 'Tags', icon: Search, run: go('/settings/tags') },
      {
        id: 'new-section',
        group: 'Actions',
        label: 'New section',
        icon: Plus,
        run: () => openNodeDialog({ mode: 'create' }),
      },
    ];
    const sections: Item[] = (tree?.nodes ?? []).map((n) => ({
      id: `node-${n.id}`,
      group: 'Sections',
      label: n.title,
      detail: tree!
        .path(n.id)
        .slice(0, -1)
        .map((p) => p.title)
        .join(' / '),
      nodeIcon: { name: n.icon, className: colorFor(tree!.colorOf(n.id)).text },
      muted: n.hidden,
      recent: { key: `node-${n.id}`, label: n.title, to: nodePath(n.id) },
      run: go(nodePath(n.id)),
    }));

    // Add a task: plain text, or /task. Goes where "Save to" says (only shown for commands).
    const auto = saveTo === undefined && !parsedRest.nodeId;
    const where = target ? tree?.byId.get(target)?.title : undefined;
    const addTask: Item = {
      id: 'add-task',
      group: slash ? 'Commands' : 'Actions',
      label: `Add task: ${parsedRest.title}`,
      detail: [parsedRest.dueDate ?? (ctx.due === 'today' ? 'today' : undefined), where ?? 'Inbox']
        .filter(Boolean)
        .join(' · '),
      icon: Plus,
      run: async () => {
        const t = await addCapturedTask(
          {
            title: parsedRest.title,
            nodeId: target,
            ...(ctx.projectId && auto ? { projectId: ctx.projectId } : {}),
            ...(parsedRest.priority ? { priority: parsedRest.priority } : {}),
            ...(parsedRest.dueDate || ctx.due === 'today'
              ? { dueDate: parsedRest.dueDate ?? toLocalDate(Date.now()) }
              : {}),
            ...(parsedRest.dueTime ? { dueTime: parsedRest.dueTime } : {}),
            ...(parsedRest.timezone ? { timezone: parsedRest.timezone } : {}),
          },
          parsedRest.tagNames,
          parsedRest.repeat,
        );
        if (t) toast(`Added “${t.title}” to ${where ?? 'Inbox'}`);
      },
    };

    // Commands: "/" lists them; "/name text" makes the real record.
    if (cmd) {
      if (!slash) {
        const list = commandsMatching(cmd.chosen ? '' : cmd.word);
        return (list.length ? list : commandsMatching('')).map((c) => ({
          id: `cmd-${c.name}`,
          group: 'Commands',
          label: `/${c.name}`,
          detail: c.hint,
          icon: COMMAND_ICON[c.name],
          keep: true,
          run: () => {
            setQuery(`/${c.name} `);
            setIndex(0);
          },
        }));
      }
      const title = parsedRest.title;
      const icon = COMMAND_ICON[slash];
      const needsTitle = slash !== 'diary' && !(slash === 'paper' || slash === 'idea' ? cmd.rest : title);
      if (needsTitle)
        return [
          {
            id: `cmd-${slash}-empty`,
            group: 'Commands',
            label: `Type what to add after /${slash}`,
            detail: commandsMatching(slash)[0]?.hint,
            icon,
            muted: true,
            keep: true,
            run: () => {},
          },
        ];
      const date = parsedRest.dueDate ?? today;
      const time = parsedRest.dueTime;
      const section = where ?? 'No section';
      const make = (label: string, detail: string, run: () => Promise<unknown>): Item[] => [
        { id: `cmd-${slash}`, group: 'Commands', label, detail, icon, run: () => void attempt(run) },
      ];
      switch (slash) {
        case 'task':
          return [addTask];
        case 'note':
          return make(`New note: ${title}`, section, async () => {
            const n = await createNote({ title, nodeId: target });
            navigate(`/notes/${n.id}`);
          });
        case 'paper':
          return make(`Add to Papers: ${cmd.rest}`, 'A DOI or arXiv link is filled in', async () => {
            const c = await papersList();
            const { record, existed } = await addPaper(c.id, cmd.rest);
            toast(
              existed ? `“${record.title}” is already in ${c.name}` : `Added “${record.title}” to ${c.name}`,
            );
            navigate(`${listPath(c.id)}?item=${record.id}`);
          });
        case 'habit':
          return make(`New habit: ${title}`, `Daily · ${section}`, async () => {
            await createHabit({ title, target: { type: 'daily' }, nodeId: target });
            toast(`Added the habit “${title}”. Change its days on Habits.`);
          });
        case 'event':
          return make(`New event: ${title}`, `${date} · ${time ?? 'all day'} · ${section}`, async () => {
            const start = at(date, time);
            const [y, m, d] = date.split('-').map(Number) as [number, number, number];
            await createEvent({
              title,
              start,
              end: time ? start + 60 * 60_000 : new Date(y, m - 1, d + 1).getTime(),
              allDay: !time,
              reminderOffsetsMin: time ? [10] : [],
              nodeId: target,
            });
            toast(`“${title}” is on your calendar`);
          });
        case 'meeting':
          return make(
            `New meeting: ${title}`,
            `${parsedRest.dueDate ? `${date} · ${time ?? '09:00'}` : 'now'} · ${section}`,
            async () => {
              const start = parsedRest.dueDate ? at(date, time ?? '09:00') : now();
              const m = await createMeeting({ title, start, nodeId: target });
              navigate(meetingPath(m.id));
            },
          );
        case 'idea':
          return make(`Catch idea: ${cmd.rest}`, 'Inbox', async () => {
            await captureIdea(cmd.rest);
            toast('Caught. It waits in the Inbox.');
          });
        case 'diary':
          return make('Open today’s journal', 'Diary', async () => navigate('/journal'));
      }
    }

    if (!q) {
      // Recent first: what you opened lately on this device (a deleted task drops out).
      const recents: Item[] = recent
        .filter((r) => !r.taskId || (tasks ?? []).some((t) => t.id === r.taskId))
        .map((r) => ({
          id: `recent-${r.key}`,
          group: 'Recent',
          label: r.label,
          detail: r.detail,
          icon: History,
          recent: r,
          run: r.taskId ? () => openTask(r.taskId!) : go(r.to ?? '/home'),
        }));
      return [...recents, ...nav, ...sections.filter((s) => !s.detail)];
    }

    const has = (s: string | undefined) => !!s && s.toLowerCase().includes(q);
    const matchedTasks: Item[] = (tasks ?? [])
      .filter((t) => has(t.title) || has(t.description))
      .sort((a, b) => Number(isClosed(a.status)) - Number(isClosed(b.status)) || b.updatedAt - a.updatedAt)
      .slice(0, MAX_PER_GROUP)
      .map((t) => ({
        id: `task-${t.id}`,
        group: 'Tasks',
        label: t.title,
        detail: t.nodeId ? tree?.byId.get(t.nodeId)?.title : 'Inbox',
        muted: isClosed(t.status),
        recent: { key: `task-${t.id}`, label: t.title, taskId: t.id },
        run: () => openTask(t.id),
      }));
    const matchedPages: Item[] = (pages ?? [])
      .filter((p) => has(p.text) && tree?.byId.has(p.nodeId))
      .slice(0, MAX_PER_GROUP)
      .map((p) => ({
        id: `page-${p.id}`,
        group: 'In pages',
        label: tree!.byId.get(p.nodeId)!.title,
        detail: snippet(p.text, q),
        icon: FileText,
        recent: { key: `node-${p.nodeId}`, label: tree!.byId.get(p.nodeId)!.title, to: nodePath(p.nodeId) },
        run: go(nodePath(p.nodeId)),
      }));
    // Lists by name, and their items by title or any text value (authors, notes, summary…).
    const listById = new Map((lists ?? []).map((c) => [c.id, c]));
    const matchedLists: Item[] = (lists ?? [])
      .filter((c) => has(c.name))
      .map((c) => ({
        id: `list-${c.id}`,
        group: 'Lists',
        label: c.name,
        icon: FileText,
        recent: { key: `list-${c.id}`, label: c.name, to: listPath(c.id) },
        run: go(listPath(c.id)),
      }));
    const matchedRecords: Item[] = (records ?? [])
      .filter(
        (r) =>
          listById.has(r.collectionId) &&
          (has(r.title) || Object.values(r.custom).some((v) => typeof v === 'string' && has(v))),
      )
      .slice(0, MAX_PER_GROUP)
      .map((r) => ({
        id: `rec-${r.id}`,
        group: 'In lists',
        label: r.title,
        detail: `${listById.get(r.collectionId)!.name} · ${r.status}`,
        recent: {
          key: `rec-${r.id}`,
          label: r.title,
          detail: listById.get(r.collectionId)!.name,
          to: `${listPath(r.collectionId)}?item=${r.id}`,
        },
        run: go(`${listPath(r.collectionId)}?item=${r.id}`),
      }));
    const matchedMeetings: Item[] = (meetings ?? [])
      .filter((m) => has(m.title) || has(m.text) || has(m.agenda) || m.attendees.some(has))
      .slice(0, MAX_PER_GROUP)
      .map((m) => ({
        id: `meeting-${m.id}`,
        group: 'Meetings',
        label: m.title,
        detail: has(m.text) ? snippet(m.text!, q) : new Date(m.start).toLocaleDateString(),
        icon: FileText,
        recent: { key: `meeting-${m.id}`, label: m.title, to: meetingPath(m.id) },
        run: go(meetingPath(m.id)),
      }));
    const matchedNotes: Item[] = (notes ?? [])
      .filter((n) => has(n.title) || has(n.text))
      .slice(0, MAX_PER_GROUP)
      .map((n) => ({
        id: `note-${n.id}`,
        group: 'Notes',
        label: noteTitle(n),
        detail: has(n.text) ? snippet(n.text, q) : undefined,
        icon: FileText,
        recent: { key: `note-${n.id}`, label: noteTitle(n), to: `/notes/${n.id}` },
        run: go(`/notes/${n.id}`),
      }));
    // Private entries never show up in search.
    const matchedJournal: Item[] = (journal ?? [])
      .filter((e) => !e.isPrivate && has(e.text))
      .slice(0, MAX_PER_GROUP)
      .map((e) => ({
        id: `journal-${e.id}`,
        group: 'Journal',
        label: new Date(`${e.date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' }),
        detail: snippet(e.text, q),
        icon: FileText,
        run: go(`/journal?date=${e.date}`),
      }));
    return [
      ...matchedTasks,
      ...sections.filter((s) => has(s.label)).slice(0, MAX_PER_GROUP),
      ...matchedPages,
      ...matchedLists,
      ...matchedRecords,
      ...matchedMeetings,
      ...matchedNotes,
      ...matchedJournal,
      ...nav.filter((n) => has(n.label)),
      addTask,
    ];
  }, [
    q,
    cmd,
    slash,
    parsedRest,
    target,
    saveTo,
    recent,
    today,
    tasks,
    tree,
    pages,
    lists,
    records,
    meetings,
    notes,
    journal,
    ctx,
    navigate,
    openTask,
    openNodeDialog,
  ]);

  const active = Math.min(index, Math.max(items.length - 1, 0));
  const run = (item: Item | undefined) => {
    if (!item) return;
    if (item.recent) addRecent(item.recent);
    if (!item.keep) onClose();
    void item.run();
  };

  return (
    <>
      <div className="border-line flex items-center gap-3 border-b px-4">
        <Search className="text-muted size-4 shrink-0" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((active + 1) % items.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((active - 1 + items.length) % items.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              run(items[active]);
            }
          }}
          placeholder="Search, jump anywhere, type a task, or / for commands"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          className="placeholder:text-muted/80 h-14 flex-1 bg-transparent text-base focus:outline-none"
        />
        <kbd className="border-line text-muted rounded border px-1.5 text-[11px]">Esc</kbd>
      </div>
      {slash && SECTIONED.has(slash) && (
        <label className="border-line text-meta text-muted flex items-center gap-3 border-b px-4 py-1.5">
          Save to
          <Select
            aria-label="Save to"
            value={target ?? ''}
            onChange={(e) => setSaveTo(e.target.value)}
            className="h-11 flex-1 md:h-9"
          >
            <option value="">{slash === 'task' ? 'Inbox' : 'No section'}</option>
            {(tree?.nodes ?? [])
              .filter((n) => !n.hidden)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {tree!
                    .path(n.id)
                    .map((p) => p.title)
                    .join(' / ')}
                </option>
              ))}
          </Select>
        </label>
      )}
      <div
        id="palette-list"
        role="listbox"
        aria-label="Results"
        className="max-h-[55dvh] overflow-y-auto p-2"
      >
        {items.map((it, i) => {
          const header = i === 0 || items[i - 1]!.group !== it.group ? it.group : null;
          const Icon = it.icon;
          return (
            <div key={it.id}>
              {header && <div className="text-muted px-2 pt-2 pb-1 text-xs font-medium">{header}</div>}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseMove={() => i !== active && setIndex(i)}
                onClick={() => run(it)}
                className={cn(
                  'flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-sm',
                  i === active && 'bg-surface-2',
                  it.muted && 'text-muted',
                )}
              >
                {it.nodeIcon ? (
                  <NodeIcon
                    name={it.nodeIcon.name}
                    className={cn('size-4 shrink-0', it.nodeIcon.className)}
                  />
                ) : Icon ? (
                  <Icon className="text-muted size-4 shrink-0" />
                ) : (
                  <span className="border-muted/60 size-3.5 shrink-0 rounded-full border-2" />
                )}
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {it.detail && <span className="text-muted max-w-[45%] truncate text-xs">{it.detail}</span>}
                {i === active && <CornerDownLeft className="text-muted size-3.5 shrink-0" />}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Ctrl+K / ⌘K: search everything, jump anywhere, or add a task from the same box. */
export function CommandPalette() {
  const open = useUIStore((s) => s.paletteOpen);
  const setOpen = useUIStore((s) => s.setPaletteOpen);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-overlay bg-scrim fixed inset-0 z-40" />
        <Dialog.Content className="anim-pop border-line bg-surface-3 fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border shadow-2xl focus:outline-none">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search everything, jump anywhere, add a task, or type / for commands that create notes, papers,
            habits, events and meetings
          </Dialog.Description>
          {open && <Palette onClose={() => setOpen(false)} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
