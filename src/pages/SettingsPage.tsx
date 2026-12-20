import {
  Bell,
  ChevronLeft,
  CalendarDays,
  ChevronRight,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Hash,
  Monitor,
  Moon,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Trash,
  Upload,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { diagnosticsReport } from '@/app/diagnostics';
import { useInstallStore } from '@/app/pwa-install';
import { attempt, toast } from '@/app/toast';
import { notesMarkdownZip } from '@/core/markdown-export';
import { aiOf, NO_SECTION } from '@/core/ai/sage';
import { useThemeStore } from '@/app/theme';
import { useOnline } from '@/app/use-media-query';
import { Card, PageHeader } from '@/components/PageHeader';
import { Confirm, Sheet } from '@/components/Sheet';
import { Badge, BlockHeader, Button, Input, Select, Segmented } from '@/components/ui';
import {
  download,
  downloadBackup,
  eraseDevice,
  importBackup,
  LAST_BACKUP_KEY,
  parseBackup,
  tasksCsv,
  type BackupFile,
} from '@/core/backup';
import { useMessages, useMeta, useProfile } from '@/core/hooks';
import { db } from '@/core/db';
import {
  getPin,
  PIN_KEY,
  removePin,
  setLockAfter,
  setPin,
  useAppLock,
  validPin,
  checkPin,
} from '@/core/repos/pin';
import { useVaultSession } from '@/core/crypto/session';
import { AccountCard } from '@/features/sync/AccountCard';
import { useSync } from '@/features/sync/SyncRunner';
import { currentSubscription, disablePush, enablePush, pushSupported, sendTestPush } from '@/core/sync/push';
import { planOf } from '@/core/domain/health';
import { adaptOf, type AdaptSettings } from '@/core/domain/adapt';
import { repeatOf } from '@/core/domain/reminders';
import { NOTIFY_CATEGORIES, notifyOff } from '@/core/domain/upcoming';
import { toICS } from '@/core/domain/ics';
import { createMessage, deleteMessage } from '@/core/repos/messages';
import { restoreFromTrash } from '@/core/repos/trash';
import { MESSAGES_OFF_KEY } from '@/features/messages/MotivationLine';
import { SectionSelect } from '@/features/plans/SectionSelect';
import { useNodeTree } from '@/features/structure/use-tree';
import { formatBytes, getStorageStatus, requestPersistentStorage, type StorageStatus } from '@/core/storage';
import type { ThemePref } from '@/core/domain/types';
import { timezoneOptions, updateProfile, updateProfileSettings } from '@/core/repos/profile';
import { tabChoices, useBottomTabs } from '@/app/BottomNav';
import { GAME_MENUS, keyFor, keyProblem } from '@/app/menus';
import { allNavItems } from '@/app/nav';
import { RETENTION_CHOICES, retentionOf } from '@/core/repos/trash';
import { useUIStore } from '@/app/ui-store';
import { cn } from '@/lib/cn';
import { isAndroidApp } from '@/lib/platform';
import { devicePermission, testOnDevice } from '@/features/reminders/device-notifications';

const BACKDROPS = [
  { value: 'realm', label: 'Realm' },
  { value: 'plain', label: 'Plain' },
] as const;

const THEMES: { value: ThemePref; label: string; icon: LucideIcon }[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    // Label and its one-line explanation on the left, the control on the right; stacked on phones.
    <div className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between md:gap-6">
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-medium md:text-sm">{label}</div>
        {hint && <div className="text-meta text-muted mt-0.5">{hint}</div>}
      </div>
      <div className="md:shrink-0">{children}</div>
    </div>
  );
}

/** Game menu keys (desktop): press a letter in a box to rebind it, Backspace for the default. */
function KeysBlock() {
  const keyMap = useUIStore((s) => s.keyMap);
  const setMenuKey = useUIStore((s) => s.setMenuKey);
  const onKey = (menuId: string, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.key === 'Backspace' || e.key === 'Delete') return setMenuKey(menuId, null);
    const problem = keyProblem(menuId, e.key, keyMap);
    if (problem) toast(problem);
    else setMenuKey(menuId, e.key);
  };
  return (
    <div className="max-md:hidden">
      <Block id="set-keys" title="Keys">
        {GAME_MENUS.map((m) => (
          <SettingRow key={m.id} label={m.title} hint={allNavItems().find((i) => i.key === m.navKey)?.title}>
            <Input
              readOnly
              aria-label={`Key for ${m.title}`}
              value={keyFor(m, keyMap).toUpperCase()}
              onKeyDown={(e) => onKey(m.id, e)}
              className="w-12 text-center font-semibold"
            />
          </SettingRow>
        ))}
        <p className="text-meta text-muted py-3">
          Click a box and press a letter to change it; Backspace puts back the default. Keys work anywhere
          except while you type in a field. N adds a task and Ctrl K searches.
        </p>
      </Block>
    </div>
  );
}

/** Phone bottom bar: choose the three tabs around ＋ (More stays, so nothing becomes unreachable). */
function BottomTabsRow() {
  const tree = useNodeTree();
  const keys = useBottomTabs();
  const choices = tabChoices(tree);
  const set = (slot: number, key: string) =>
    void attempt(() =>
      updateProfileSettings((cur) => {
        // Start from what's saved (not this screen's copy): quick changes to two slots both stick.
        const saved =
          Array.isArray(cur.bottomTabs) && cur.bottomTabs.length === 3 ? (cur.bottomTabs as string[]) : keys;
        return { bottomTabs: saved.map((k, i) => (i === slot ? key : k)) };
      }),
    );
  return (
    <SettingRow label="Phone bottom bar" hint="The three tabs next to ＋. More is always there.">
      <div className="flex flex-col gap-2 md:flex-row">
        {keys.map((k, slot) => (
          <Select
            key={slot}
            aria-label={`Bottom bar tab ${slot + 1}`}
            value={k}
            onChange={(e) => set(slot, e.target.value)}
            className="md:w-36"
          >
            {choices.map((c) => (
              <option key={c.key} value={c.key}>
                {c.key.startsWith('node:') ? `Section: ${c.label}` : c.label}
              </option>
            ))}
          </Select>
        ))}
      </div>
    </SettingRow>
  );
}

function DiagnosticsButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      onClick={() => void navigator.clipboard?.writeText(diagnosticsReport()).then(() => setCopied(true))}
    >
      {copied ? 'Copied' : 'Copy diagnostics'}
    </Button>
  );
}

/** A block of settings: its title over the strong hairline, then ruled rows. */
function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-8">
      <BlockHeader id={id} title={title} />
      <div className="divide-line divide-y">{children}</div>
    </section>
  );
}

function LinkRow({
  to,
  icon: Icon,
  label,
  hint,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  hint: string;
}) {
  return (
    <Link to={to} className="hover:bg-surface-2 flex min-h-14 items-center gap-3 px-1 py-2.5">
      <Icon className="text-muted size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-medium md:text-sm">{label}</div>
        <div className="text-meta text-muted">{hint}</div>
      </div>
      <ChevronRight className="text-muted size-4" />
    </Link>
  );
}

/** Experience and levels on or off (per device); off keeps the world without the numbers. */
function ProgressionRow() {
  const on = useUIStore((s) => s.progression);
  const setOn = useUIStore((s) => s.setProgression);
  return (
    <SettingRow
      label="Progression"
      hint="Experience, levels and achievements, counted only from what you really did. Off keeps just the world."
    >
      <Segmented
        label="Progression"
        options={[
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ]}
        value={on ? 'on' : 'off'}
        onChange={(v) => setOn(v === 'on')}
      />
    </SettingRow>
  );
}

export function ago(ms: number | undefined): string {
  if (!ms) return 'Never';
  const d = new Date(ms);
  const days = Math.floor((Date.now() - ms) / 86_400_000);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (days === 0) return `Today at ${time}`;
  if (days === 1) return `Yesterday at ${time}`;
  return `${days} days ago (${d.toLocaleDateString([], { day: 'numeric', month: 'short' })})`;
}

/** No backup yet, or the last one is over a week old. */
export const stale = (ms: number | undefined) => !ms || Date.now() - ms > 7 * 86_400_000;

/** Inside the confirm for something risky: when you last backed up, and a backup in one click. */
export function BackupFirst() {
  const last = useMeta<number>(LAST_BACKUP_KEY);
  return (
    <div className="border-line mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
      <span className="text-meta">
        Last backup: <b className="text-fg">{ago(last)}</b>
      </span>
      <Button
        size="sm"
        onClick={() =>
          void attempt(async () => {
            await downloadBackup();
            toast('Backup saved');
          })
        }
      >
        <Download className="size-4" /> Download backup first
      </Button>
    </div>
  );
}

/** The Sage: off until you turn it on, and it reads only the areas you tick. */
function SageSettings() {
  const ai = aiOf(useProfile()?.settings);
  const tree = useNodeTree();
  const roots = (tree?.nodes ?? []).filter((n) => !n.parentId);
  const set = (change: Partial<typeof ai>) =>
    void attempt(() => updateProfileSettings((cur) => ({ ai: { ...aiOf(cur), ...change } })));
  const toggleArea = (id: string, on: boolean) =>
    set({ areas: on ? [...new Set([...ai.areas, id])] : ai.areas.filter((a) => a !== id) });
  const areas = [
    ...roots.map((n) => ({ id: n.id, label: n.title })),
    { id: NO_SECTION, label: 'Inbox (no section)' },
  ];
  return (
    <>
      <Block id="set-sage" title="The Sage">
        <SettingRow
          label="Ask the Sage"
          hint="An advisor on free AI services: Cloudflare Workers AI, then Groq when Cloudflare is busy. Open it from the game menu (Esc)."
        >
          <Segmented
            label="Ask the Sage"
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            value={ai.enabled ? 'on' : 'off'}
            onChange={(v) => set({ enabled: v === 'on' })}
          />
        </SettingRow>
        <SettingRow
          label="What it may read"
          hint={
            <>
              Only open tasks, notes and habits from the areas you tick, and only the few a question needs.
              You see every item before anything is sent.{' '}
              <b className="text-fg">Your journal and the Vault are never sent.</b>
              <span className="mt-2 flex flex-col">
                {areas.map((a) => (
                  <label key={a.id} className="text-fg flex min-h-11 items-center gap-2.5 md:min-h-8">
                    <input
                      type="checkbox"
                      className="accent-accent size-4"
                      checked={ai.areas.includes(a.id)}
                      onChange={(e) => toggleArea(a.id, e.target.checked)}
                    />
                    {a.label}
                  </label>
                ))}
              </span>
            </>
          }
        >
          <span className="text-meta text-muted">
            {ai.areas.length ? `${ai.areas.length} allowed` : 'Nothing allowed'}
          </span>
        </SettingRow>
        <SettingRow
          label="Privacy"
          hint="Your AI keys live on the server, never in the app. Nothing you ask or get back is stored: the server keeps only a count of questions per day (50 unless you change it). Cloudflare says it doesn’t train on what you send; Groq keeps nothing by default."
        >
          <span />
        </SettingRow>
      </Block>
    </>
  );
}

/** Notes, section pages and journal entries as Markdown files, for Obsidian or any editor. */
function MarkdownExportRow() {
  const [withPrivate, setWithPrivate] = useState(false);
  const unlocked = useVaultSession((v) => !!v.key);
  return (
    <SettingRow
      label="Notes as Markdown"
      hint={
        <>
          A zip of your notes, section pages and journal, one .md file each.
          <label className="text-fg mt-2 flex min-h-11 items-center gap-2.5 md:min-h-8">
            <input
              type="checkbox"
              className="accent-accent size-4"
              checked={withPrivate}
              onChange={(e) => setWithPrivate(e.target.checked)}
            />
            Include private journal entries
          </label>
          {withPrivate && !unlocked && (
            <span className="block">
              Private entries are encrypted: unlock the Vault first, or they are left out.
            </span>
          )}
        </>
      }
    >
      <Button
        size="sm"
        onClick={() =>
          void attempt(async () => {
            const { blob, files, skippedPrivate } = await notesMarkdownZip(withPrivate);
            if (!files) return toast('Nothing to export yet: no notes, pages or journal entries.');
            download(blob, 'personal-os-notes.zip', 'application/zip');
            toast(
              `Exported ${files} file${files === 1 ? '' : 's'}` +
                (skippedPrivate
                  ? `. ${skippedPrivate} private journal entr${skippedPrivate === 1 ? 'y' : 'ies'} left out`
                  : ''),
            );
          })
        }
      >
        <FileText className="size-4" /> Export Markdown
      </Button>
    </SettingRow>
  );
}

function ImportDialog({ file, onClose }: { file: BackupFile; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const counts = Object.entries(file.tables)
    .filter(([k, v]) => k !== 'activityLog' && v && v.length)
    .map(([k, v]) => `${v!.length} ${k}`)
    .join(', ');

  const run = async (mode: 'merge' | 'replace') => {
    setBusy(true);
    const res = await attempt(async () => {
      if (mode === 'replace') await downloadBackup(); // safety copy of what's here now
      return importBackup(file, mode);
    });
    setBusy(false);
    if (res) {
      toast(`Imported: ${res.added} added, ${res.updated} updated, ${res.unchanged} unchanged`);
      onClose();
    }
  };

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title="Import backup"
      description={`From ${new Date(file.exportedAt).toLocaleString()}: ${counts || 'no records'}.`}
    >
      <div className="space-y-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run('merge')}
          className="border-line-strong hover:bg-surface-2 w-full rounded-md border p-4 text-left"
        >
          <div className="text-sm font-semibold">Merge (recommended)</div>
          <div className="text-meta text-muted mt-0.5">
            Keeps everything on this device and adds what’s missing. If a record exists in both, the more
            recently edited one wins.
          </div>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run('replace')}
          className="border-line-strong hover:border-danger hover:bg-surface-2 w-full rounded-md border p-4 text-left"
        >
          <div className="text-danger text-sm font-semibold">Replace everything</div>
          <div className="text-meta text-muted mt-0.5">
            Deletes all data on this device and loads the backup exactly. A backup of your current data is
            downloaded first.
          </div>
        </button>
      </div>
    </Sheet>
  );
}

/** Settings in four parts, so each fits a phone screen or two. */
const PARTS = [
  {
    key: 'general',
    label: 'General',
    icon: UserRound,
    hint: 'Name, time zone, theme, bottom bar, sections, messages',
  },
  {
    key: 'reminders',
    label: 'Reminders & privacy',
    icon: Bell,
    hint: 'Notifications, remind again, quiet hours, app lock',
  },
  { key: 'ai', label: 'The Sage (AI)', icon: Sparkles, hint: 'Off by default; choose what it may read' },
  { key: 'data', label: 'Data & sync', icon: Database, hint: 'Backup, import, export, storage, account' },
  {
    key: 'app',
    label: 'About this app',
    icon: Smartphone,
    hint: 'Install, version, connection, diagnostics',
  },
] as const;

export function SettingsPage() {
  const { part } = useParams();
  const current = PARTS.find((x) => x.key === part);
  const show = (key: (typeof PARTS)[number]['key']) => current?.key === key;
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const plain = useThemeStore((s) => s.plain);
  const setPlain = useThemeStore((s) => s.setPlain);
  const { deferred, installed, promptInstall } = useInstallStore();
  const online = useOnline();
  const profile = useProfile();
  const lastBackup = useMeta<number>(LAST_BACKUP_KEY);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const zones = useMemo(() => timezoneOptions(profile?.timezone), [profile?.timezone]);

  useEffect(() => {
    void getStorageStatus().then(setStorage);
  }, []);

  const askPersist = async () => {
    await requestPersistentStorage();
    setStorage(await getStorageStatus());
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const parsed = await attempt(async () => parseBackup(await f.text()));
    if (parsed) setPending(parsed);
    if (fileInput.current) fileInput.current.value = '';
  };

  const displayName = (profile?.settings.displayName as string | undefined) ?? '';

  return (
    <>
      {current ? (
        <>
          <Link
            to="/settings"
            className="text-muted hover:text-fg mb-2 inline-flex items-center gap-1 text-sm max-md:min-h-11"
          >
            <ChevronLeft className="size-4" /> Settings
          </Link>
          <PageHeader title={current.label} icon={current.icon} />
        </>
      ) : (
        <>
          <PageHeader title="Settings" icon={Settings} />
          <nav aria-label="Settings" className="divide-line divide-y">
            {PARTS.map((x) => (
              <LinkRow key={x.key} to={`/settings/${x.key}`} icon={x.icon} label={x.label} hint={x.hint} />
            ))}
          </nav>
        </>
      )}

      {show('general') && (
        <>
          <Block id="set-workspace" title="Workspace">
            <LinkRow
              to="/settings/sections"
              icon={FolderTree}
              label="Sections"
              hint="Add, rename, reorder, nest, hide, recolor"
            />
            <LinkRow to="/settings/tags" icon={Hash} label="Tags" hint="Rename, recolor or delete tags" />
            <LinkRow
              to="/trash"
              icon={Trash}
              label="Trash"
              hint={`Restore deleted items (kept ${retentionOf(profile?.settings)} days)`}
            />
          </Block>

          <Block id="set-messages" title="Messages">
            <MessagesCard />
          </Block>

          <Block id="set-appearance" title="Appearance">
            <SettingRow label="Theme" hint="Light is the default. System follows your device.">
              <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
            </SettingRow>
            <SettingRow label="Backdrop" hint="Realm floats the page over a sky. Plain shows just the page.">
              <Segmented
                label="Backdrop"
                options={BACKDROPS}
                value={plain ? 'plain' : 'realm'}
                onChange={(v) => setPlain(v === 'plain')}
              />
            </SettingRow>
            <ProgressionRow />
            <BottomTabsRow />
          </Block>

          <KeysBlock />

          {profile && (
            <Block id="set-profile" title="Profile">
              <SettingRow label="Name">
                <Input
                  key={displayName}
                  defaultValue={displayName}
                  aria-label="Name"
                  placeholder="Your first name"
                  className="md:w-56"
                  onBlur={(e) =>
                    e.target.value.trim() !== displayName &&
                    void attempt(() =>
                      updateProfileSettings({ displayName: e.target.value.trim() || undefined }),
                    )
                  }
                />
              </SettingRow>
              <SettingRow label="Time zone" hint="Used for due dates and daily statistics.">
                <Select
                  aria-label="Time zone"
                  value={profile.timezone}
                  onChange={(e) => void attempt(() => updateProfile({ timezone: e.target.value }))}
                  className="md:w-56"
                >
                  {zones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </Select>
              </SettingRow>
              <SettingRow label="Week starts on">
                <Select
                  aria-label="Week starts on"
                  value={profile.weekStartsOn}
                  onChange={(e) =>
                    void attempt(() => updateProfile({ weekStartsOn: Number(e.target.value) as 0 | 1 }))
                  }
                  className="md:w-56"
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </Select>
              </SettingRow>
            </Block>
          )}
        </>
      )}

      {show('ai') && <SageSettings />}

      {show('data') && (
        <>
          <section aria-labelledby="set-sync" className="mb-8">
            <BlockHeader id="set-sync" title="Account & sync" />
            {/* Sign-in and sync status are one object; AccountCard pads itself. */}
            <Card className="p-0">
              <AccountCard />
            </Card>
          </section>

          <Block id="set-backup" title="Backup & data">
            <SettingRow
              label="Full backup"
              hint={
                <>
                  Everything in one readable JSON file. Last backup:{' '}
                  <b className="text-fg">{ago(lastBackup)}</b>
                  {stale(lastBackup) && (
                    <Badge tone="warning" className="ml-1.5 align-middle">
                      Due
                    </Badge>
                  )}
                </>
              }
            >
              <Button size="sm" variant="primary" onClick={() => void attempt(downloadBackup)}>
                <Download className="size-4" /> Download backup
              </Button>
            </SettingRow>
            <SettingRow
              label="Keep deleted items"
              hint="How long Trash (Lost & Found) keeps things before removing them for good, on every device."
            >
              <Segmented
                label="Keep deleted items"
                options={RETENTION_CHOICES.map((d) => ({ value: String(d), label: `${d} days` }))}
                value={String(retentionOf(profile?.settings))}
                onChange={(v) => void attempt(() => updateProfileSettings({ trashDays: Number(v) }))}
              />
            </SettingRow>
            <SettingRow label="Restore / import" hint="Load a backup file (merge or replace).">
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  aria-label="Choose backup file"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
                <Button size="sm" onClick={() => fileInput.current?.click()}>
                  <Upload className="size-4" /> Import…
                </Button>
              </>
            </SettingRow>
            <MarkdownExportRow />
            <SettingRow label="Tasks spreadsheet" hint="CSV for Excel or Google Sheets.">
              <Button
                size="sm"
                onClick={() =>
                  void attempt(async () =>
                    download(await tasksCsv(), 'personal-os-tasks.csv', 'text/csv;charset=utf-8'),
                  )
                }
              >
                <FileSpreadsheet className="size-4" /> Export CSV
              </Button>
            </SettingRow>
            <SettingRow
              label="Calendar file (.ics)"
              hint="Events, dated tasks, deadlines, birthdays and habit reminders. Import it into Google Calendar or your phone's calendar so you're reminded even when this app is closed. Export again after changes."
            >
              <Button
                size="sm"
                onClick={() =>
                  void attempt(async () => {
                    const [events, tasks, collections, records, habits] = await Promise.all([
                      db.events.toArray(),
                      db.tasks.toArray(),
                      db.collections.toArray(),
                      db.records.toArray(),
                      db.habits.toArray(),
                    ]);
                    const ics = toICS(
                      { events, tasks, collections, records, habits, healthPlan: planOf(profile?.settings) },
                      Date.now(),
                      profile?.timezone,
                    );
                    download(ics, 'personal-os.ics', 'text/calendar;charset=utf-8');
                  })
                }
              >
                <CalendarDays className="size-4" /> Export .ics
              </Button>
            </SettingRow>
            <SettingRow label="Erase this device" hint="Delete all data here and start over.">
              <Button
                size="sm"
                className="text-danger hover:text-danger"
                onClick={() => setConfirmErase(true)}
              >
                Erase…
              </Button>
            </SettingRow>
          </Block>

          <Block id="set-storage" title="Storage on this device">
            <SettingRow
              label="Persistent storage"
              hint="Asks the browser never to clear your data to free up space. Installing the app usually grants this."
            >
              {storage?.persisted ? (
                <span className="text-success text-sm font-medium">Protected</span>
              ) : (
                <Button size="sm" onClick={() => void askPersist()}>
                  Request protection
                </Button>
              )}
            </SettingRow>
            <SettingRow
              label="Storage used"
              hint="Your data lives only in this browser until sync arrives (M5)."
            >
              <span className="text-muted text-sm tabular-nums">
                {formatBytes(storage?.usageBytes)} of {formatBytes(storage?.quotaBytes)}
              </span>
            </SettingRow>
          </Block>
        </>
      )}

      {show('app') && (
        <Block id="set-app" title="This app">
          <SettingRow
            label="Install"
            hint={
              installed ? 'Running as an installed app.' : 'Add Personal OS to your home screen or desktop.'
            }
          >
            {installed ? (
              <span className="text-success text-sm font-medium">Installed</span>
            ) : deferred ? (
              <Button size="sm" variant="primary" onClick={() => void promptInstall()}>
                <Download className="size-4" /> Install app
              </Button>
            ) : (
              <span className="text-muted text-xs">Use the browser menu → Install app</span>
            )}
          </SettingRow>
          <SettingRow label="Connection">
            <span className={cn('text-sm', online ? 'text-success' : 'text-muted')}>
              {online ? 'Online' : 'Offline'}
            </span>
          </SettingRow>
          <SettingRow label="Version">
            <span className="text-muted text-sm tabular-nums">{__APP_VERSION__}</span>
          </SettingRow>
          <SettingRow
            label="Diagnostics"
            hint="If something looks wrong, copy this report and send it to the developer. It contains no tasks, names or notes."
          >
            <DiagnosticsButton />
          </SettingRow>
        </Block>
      )}

      {show('reminders') && (
        <>
          <Block id="set-reminders" title="Notifications">
            <SettingRow
              label="Reminders"
              hint={
                isAndroidApp
                  ? 'Reminders reach this phone even when the app is closed. If a test arrives but reminders do not, set Battery to Unrestricted for Personal OS in Android Settings.'
                  : 'Reminders show inside the app while it is open. Allow notifications to also see them when this tab is in the background.'
              }
            >
              <NotificationsButton />
            </SettingRow>
            {pushSupported() && (
              <SettingRow
                label="When the app is closed"
                hint="Get reminders on this device even when the app isn't open. Turn it on for each device you use. On iPhone, add the app to the Home Screen first."
              >
                <PushControls />
              </SettingRow>
            )}
            {(pushSupported() || isAndroidApp) && (
              <SettingRow
                label="Notify me about"
                hint="Which reminders reach your devices when the app is closed. Applies to all your devices. Reminders inside the app stay as they are."
              >
                <NotifyCategories />
              </SettingRow>
            )}
            <SettingRow
              label="Remind again until done"
              hint="Habits and overdue tasks keep reminding you at this interval until you do them (or skip them). Dismissing a reminder doesn't mark anything done. A habit can have its own setting."
            >
              <Select
                aria-label="Remind again every"
                value={String(repeatOf(profile?.settings, ['22:30', '07:00']).everyMin)}
                onChange={(e) =>
                  void attempt(() => updateProfileSettings({ remindEveryMin: Number(e.target.value) }))
                }
                className="md:w-48"
              >
                <option value="0">Just once</option>
                <option value="15">Every 15 minutes</option>
                <option value="30">Every 30 minutes</option>
                <option value="60">Every hour</option>
                <option value="120">Every 2 hours</option>
                <option value="180">Every 3 hours</option>
              </Select>
            </SettingRow>
            <SettingRow
              label="Quiet hours"
              hint="No reminders between these times. Leave as is to follow your Health plan's bedtime and wake-up."
            >
              <div className="flex items-center gap-2">
                {(['from', 'to'] as const).map((k, i) => {
                  const plan = planOf(profile?.settings);
                  const q = repeatOf(profile?.settings, [plan?.bed ?? '22:30', plan?.wake ?? '07:00']).quiet;
                  return (
                    <Input
                      key={k}
                      type="time"
                      aria-label={`Quiet hours ${k}`}
                      value={q[i]}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!v) return;
                        void attempt(() =>
                          // From the latest saved pair, so changing both ends quickly keeps both.
                          updateProfileSettings((cur) => {
                            const p = planOf(cur);
                            const saved = repeatOf(cur, [p?.bed ?? '22:30', p?.wake ?? '07:00']).quiet;
                            return { remindQuiet: i === 0 ? [v, saved[1]] : [saved[0], v] };
                          }),
                        );
                      }}
                      className="w-32"
                    />
                  );
                })}
              </div>
            </SettingRow>
          </Block>
          <AdaptBlock />
          <AppLockCard />
        </>
      )}

      {pending && <ImportDialog file={pending} onClose={() => setPending(null)} />}
      <Confirm
        open={confirmErase}
        onOpenChange={setConfirmErase}
        title="Erase everything on this device?"
        description={
          <>
            All sections, tasks, tags, history and settings on this device are deleted and you start again
            from setup. This can’t be undone.
            <BackupFirst />
          </>
        }
        confirmLabel="Erase this device"
        danger
        onConfirm={async () => {
          await attempt(eraseDevice);
          window.location.assign('/');
        }}
      />
    </>
  );
}

const DURATIONS = [
  { key: 'task', label: 'Task' },
  { key: 'habit', label: 'Habit' },
  { key: 'gym', label: 'Gym' },
  { key: 'meal', label: 'Meal' },
] as const;

/** The adaptive day: off, suggest or automatic; when it proposes; the lengths it assumes. */
function AdaptBlock() {
  const profile = useProfile();
  const a = adaptOf(profile?.settings);
  const save = (change: (cur: AdaptSettings) => Partial<AdaptSettings>) =>
    void attempt(() =>
      updateProfileSettings((cur) => {
        const now = adaptOf(cur);
        return { adapt: { ...now, ...change(now) } };
      }),
    );
  return (
    <Block id="set-adapt" title="Adjusting your day">
      <SettingRow
        label="When you wake up late or go to bed late"
        hint="After I'm up or Going to bed, the rest of the day is worked out again around what's fixed. Suggest shows the changes for you to accept; Automatic applies them, with Undo. Planned times never change."
      >
        <Select
          aria-label="Adjusting your day"
          value={a.mode}
          onChange={(e) => save(() => ({ mode: e.target.value as AdaptSettings['mode'] }))}
          className="md:w-48"
        >
          <option value="suggest">Suggest changes</option>
          <option value="auto">Adjust automatically</option>
          <option value="off">Off</option>
        </Select>
      </SettingRow>
      {a.mode !== 'off' && (
        <>
          <SettingRow label="Only when something moves by" hint="Smaller shifts aren't worth a suggestion.">
            <Select
              aria-label="Only when something moves by"
              value={String(a.thresholdMin)}
              onChange={(e) => save(() => ({ thresholdMin: Number(e.target.value) }))}
              className="md:w-48"
            >
              {[10, 20, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n} minutes
                </option>
              ))}
            </Select>
          </SettingRow>
          <SettingRow label="Free time after each item" hint="Kept between things that are moved.">
            <Select
              aria-label="Free time after each item"
              value={String(a.bufferMin)}
              onChange={(e) => save(() => ({ bufferMin: Number(e.target.value) }))}
              className="md:w-48"
            >
              {[0, 5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} minutes` : 'None'}
                </option>
              ))}
            </Select>
          </SettingRow>
          <SettingRow
            label="How long things take"
            hint="Used when a task has no estimate or a habit no length of its own (minutes)."
          >
            <div className="grid grid-cols-2 gap-2 md:w-80">
              {DURATIONS.map((d) => (
                <label key={d.key} className="flex items-center gap-2 text-sm">
                  <span className="w-12">{d.label}</span>
                  <Input
                    key={`${d.key}-${a.defaults[d.key]}`}
                    type="number"
                    inputMode="numeric"
                    min={5}
                    max={480}
                    step={5}
                    defaultValue={a.defaults[d.key]}
                    onBlur={(e) => {
                      const n = Math.round(Number(e.target.value));
                      if (n >= 5 && n <= 480 && n !== a.defaults[d.key])
                        save((cur) => ({ defaults: { ...cur.defaults, [d.key]: n } }));
                      else e.target.value = String(a.defaults[d.key]);
                    }}
                    className="w-20"
                  />
                </label>
              ))}
            </div>
          </SettingRow>
        </>
      )}
    </Block>
  );
}

function NotifyCategories() {
  const profile = useProfile();
  const off = notifyOff(profile?.settings);
  return (
    <div className="grid gap-1 md:w-80">
      {NOTIFY_CATEGORIES.map((c) => (
        <label key={c.key} className="flex min-h-11 items-center gap-2.5 text-[15px] md:min-h-8 md:text-sm">
          <input
            type="checkbox"
            checked={!off.includes(c.key)}
            onChange={(e) => {
              const on = e.target.checked;
              void attempt(() =>
                updateProfileSettings((cur) => {
                  const now = notifyOff(cur);
                  return { notify: { off: on ? now.filter((k) => k !== c.key) : [...now, c.key] } };
                }),
              );
            }}
            className="accent-[var(--fg)]"
          />
          {c.label}
        </label>
      ))}
    </div>
  );
}

function PushControls() {
  const session = useSync((st) => st.session);
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void currentSubscription().then((sub) => setOn(!!sub && Notification.permission === 'granted'));
  }, []);
  if (!session)
    return (
      <Link to="/settings/data" className="text-sm font-medium underline underline-offset-2">
        Sign in first (Data &amp; sync)
      </Link>
    );
  if (on === null) return null;
  const run = (fn: () => Promise<void>, done: string, next?: boolean) => {
    setBusy(true);
    void attempt(async () => {
      await fn();
      if (next !== undefined) setOn(next);
      toast(done);
    }).finally(() => setBusy(false));
  };
  if (!on)
    return (
      <Button
        size="sm"
        disabled={busy}
        onClick={() => run(enablePush, 'Notifications are on for this device.', true)}
      >
        Turn on for this device
      </Button>
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-success text-sm font-medium">On for this device</span>
      <Button
        size="sm"
        disabled={busy}
        onClick={() =>
          run(
            sendTestPush,
            'Test sent. It arrives within a minute; switch to another app to see it, since reminders show inside the app while it’s in front.',
          )
        }
      >
        Send a test
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={() => run(disablePush, 'Notifications are off for this device.', false)}
      >
        Turn off
      </Button>
    </div>
  );
}

/** The Android app notifies through the phone, not the web Notification API (missing in its WebView). */
function DeviceNotifications() {
  const [perm, setPerm] = useState<string>();
  useEffect(() => void devicePermission().then(setPerm), []);
  if (perm === 'denied')
    return (
      <span className="text-muted text-xs">
        Off: turn on in Android Settings → Apps → Personal OS → Notifications
      </span>
    );
  return (
    <Button
      size="sm"
      onClick={() =>
        void attempt(async () => {
          const ok = await testOnDevice();
          setPerm(ok ? 'granted' : 'denied');
          if (ok) toast('A test notification arrives in 5 seconds');
        })
      }
    >
      {perm === 'granted' ? 'Send a test' : 'Allow notifications'}
    </Button>
  );
}

function NotificationsButton() {
  return isAndroidApp ? <DeviceNotifications /> : <WebNotifications />;
}

function WebNotifications() {
  const supported = 'Notification' in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : 'denied');
  if (!supported) return <span className="text-muted text-xs">Not supported here</span>;
  if (perm === 'granted') return <span className="text-success text-sm font-medium">Allowed</span>;
  if (perm === 'denied') return <span className="text-muted text-xs">Blocked in browser settings</span>;
  return (
    <Button size="sm" onClick={() => void Notification.requestPermission().then(setPerm)}>
      Allow notifications
    </Button>
  );
}

function MessagesCard() {
  const off = useMeta<boolean>(MESSAGES_OFF_KEY);
  const mine = useMessages();
  const [text, setText] = useState('');
  const [nodeId, setNodeId] = useState<string>();
  return (
    <div className="space-y-3 py-3">
      <label className="flex min-h-11 items-center gap-2.5 text-[15px] md:min-h-0 md:text-sm">
        <input
          type="checkbox"
          checked={!off}
          onChange={(e) => void db.meta.put({ key: MESSAGES_OFF_KEY, value: !e.target.checked })}
          className="accent-[var(--fg)]"
        />
        Show a short motivational line under Today and section titles
      </label>
      {!off && (
        <>
          <form
            className="flex flex-col gap-2 md:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              void attempt(() => createMessage(text, nodeId));
              setText('');
            }}
          >
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add your own line, e.g. One more experiment, then rest."
              aria-label="Your message"
              className="md:flex-1"
            />
            <SectionSelect value={nodeId} onChange={setNodeId} noneLabel="Anywhere" className="md:w-44" />
            <Button type="submit" disabled={!text.trim()}>
              Add
            </Button>
          </form>
          {!!mine?.length && (
            <ul className="divide-line border-line divide-y border-t">
              {mine.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-1.5 text-[15px] md:text-sm">
                  <span className="min-w-0 flex-1">{m.text}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete message ${m.text}`}
                    onClick={() =>
                      void attempt(async () => {
                        const b = await deleteMessage(m.id);
                        if (b) toast('Message moved to Trash', () => restoreFromTrash(b));
                      })
                    }
                  >
                    <Trash className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

const LOCK_AFTER = [
  { value: 0, label: 'Right away' },
  { value: 60_000, label: 'After 1 minute away' },
  { value: 5 * 60_000, label: 'After 5 minutes away' },
  { value: 15 * 60_000, label: 'After 15 minutes away' },
];

/** App PIN: a privacy screen for this device. */
function AppLockCard() {
  const cfg = useMeta<{ afterMs: number }>(PIN_KEY);
  const [mode, setMode] = useState<'idle' | 'set' | 'remove'>('idle');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const reset = () => {
    setMode('idle');
    setA('');
    setB('');
  };
  return (
    <Block id="set-lock" title="App lock">
      <SettingRow
        label="PIN"
        hint={
          cfg
            ? 'On. Asked when the app opens and when you come back to it.'
            : 'Ask for a PIN when the app opens, so someone with your phone or laptop can’t look around. It doesn’t encrypt anything; the Vault does that.'
        }
      >
        {cfg ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                useAppLock.getState().set(true);
                useVaultSession.getState().lock();
              }}
            >
              Lock now
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode('remove')}>
              Turn off
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={() => setMode('set')}>
            Set a PIN
          </Button>
        )}
      </SettingRow>
      {cfg && (
        <SettingRow label="Lock again" hint="When you switch away from the app and come back.">
          <Select
            aria-label="Lock again"
            value={cfg.afterMs}
            onChange={(e) => void attempt(() => setLockAfter(Number(e.target.value)))}
            className="md:w-auto"
          >
            {LOCK_AFTER.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </SettingRow>
      )}
      {mode !== 'idle' && (
        <form
          className="flex flex-wrap items-center gap-2 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(async () => {
              if (mode === 'set') {
                if (a !== b) throw new Error('The two PINs don’t match.');
                await setPin(a, (await getPin())?.afterMs ?? 60_000);
                useAppLock.getState().set(false);
                toast('PIN set. You’ll be asked for it when the app opens.');
              } else {
                if (!(await checkPin(a))) throw new Error('That’s not the PIN.');
                await removePin();
                toast('App lock turned off');
              }
              reset();
            });
          }}
        >
          <Input
            type="password"
            inputMode="numeric"
            aria-label={mode === 'set' ? 'New PIN' : 'Current PIN'}
            placeholder={mode === 'set' ? 'New PIN (4–8 digits)' : 'Current PIN'}
            value={a}
            maxLength={8}
            onChange={(e) => setA(e.target.value.replace(/\D/g, ''))}
            className="max-md:flex-1 md:w-44"
          />
          {mode === 'set' && (
            <Input
              type="password"
              inputMode="numeric"
              aria-label="PIN again"
              placeholder="Again"
              value={b}
              maxLength={8}
              onChange={(e) => setB(e.target.value.replace(/\D/g, ''))}
              className="max-md:flex-1 md:w-32"
            />
          )}
          <Button
            type="submit"
            size="sm"
            variant="primary"
            disabled={mode === 'set' ? !validPin(a) || !b : !a}
          >
            {mode === 'set' ? 'Save PIN' : 'Turn off'}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={reset}>
            Cancel
          </Button>
        </form>
      )}
    </Block>
  );
}
