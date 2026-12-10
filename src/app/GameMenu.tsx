import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, ChevronRight, Lock, Play, Settings, Sparkles, Undo2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Segmented } from '@/components/ui';
import { downloadBackup, LAST_BACKUP_KEY } from '@/core/backup';
import { useVaultSession } from '@/core/crypto/session';
import { db } from '@/core/db';
import { useMeta, useProfile } from '@/core/hooks';
import { PIN_KEY, useAppLock } from '@/core/repos/pin';
import { retentionOf } from '@/core/repos/trash';
import { aiOf } from '@/core/ai/sage';
import { cn } from '@/lib/cn';
import { ago, stale } from '@/pages/SettingsPage';
import { resolveTheme, useThemeStore } from './theme';
import { attempt, toast } from './toast';

const row =
  'hover:bg-surface-2 flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors';

function Row({
  icon: Icon,
  title,
  hint,
  end,
}: {
  icon: LucideIcon;
  title: string;
  hint?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <>
      <Icon aria-hidden className="text-muted size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        {hint && <span className="text-meta text-muted block">{hint}</span>}
      </span>
      {end}
    </>
  );
}

/**
 * The game menu (RPG world, stage R5), opened by Esc on the map: resume, save a backup, Lost & Found,
 * settings, lock, and the look (light or dark, realm or plain). Each does what its Settings twin does.
 */
export function GameMenuPanel() {
  const lastBackup = useMeta<number>(LAST_BACKUP_KEY);
  const settings = useProfile()?.settings;
  const keep = retentionOf(settings);
  const sageOn = aiOf(settings).enabled;
  const hasPin = useLiveQuery(async () => !!(await db.meta.get(PIN_KEY)), []);
  const { theme, setTheme, plain, setPlain } = useThemeStore();
  const night = resolveTheme(theme) === 'dark';

  const save = () =>
    void attempt(async () => {
      await downloadBackup();
      toast('Backup saved to your downloads');
    });
  const lock = () => {
    useVaultSession.getState().lock();
    useAppLock.getState().set(true);
  };

  return (
    <div className="mx-auto max-w-xl pb-4">
      <nav aria-label="Game menu" className="flex flex-col gap-1">
        <Dialog.Close className={row}>
          <Row icon={Play} title="Resume" hint="Back to the map" />
        </Dialog.Close>
        <button type="button" className={row} onClick={save}>
          <Row
            icon={Archive}
            title="Save backup"
            hint={
              <>
                Everything in one file. Last saved:{' '}
                <span className={cn(stale(lastBackup) && 'text-danger')}>{ago(lastBackup)}</span>
              </>
            }
          />
        </button>
        <Link to={{ search: '?menu=lost' }} replace state={{ menu: true }} className={row}>
          <Row
            icon={Undo2}
            title="Lost & Found"
            hint={`What you deleted, kept for ${keep} days`}
            end={<ChevronRight aria-hidden className="text-muted size-4" />}
          />
        </Link>
        <Link to={{ search: '?menu=sage' }} replace state={{ menu: true }} className={row}>
          <Row
            icon={Sparkles}
            title="Ask the Sage"
            hint={
              sageOn ? 'An AI advisor. You see what it reads.' : 'AI advisor, off. Turn it on in Settings.'
            }
            end={<ChevronRight aria-hidden className="text-muted size-4" />}
          />
        </Link>
        <Link to="/settings/general" replace className={row}>
          <Row
            icon={Settings}
            title="Settings"
            hint="Everything else, keys included"
            end={<ChevronRight aria-hidden className="text-muted size-4" />}
          />
        </Link>
        {hasPin && (
          <button type="button" className={row} onClick={lock}>
            <Row icon={Lock} title="Lock" hint="Ask for your PIN, and lock the Vault" />
          </button>
        )}
      </nav>
      <div className="border-line mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t px-3 pt-4">
        <Segmented
          label="Theme"
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          value={night ? 'dark' : 'light'}
          onChange={setTheme}
        />
        <Segmented
          label="Backdrop"
          options={[
            { value: 'realm', label: 'Realm' },
            { value: 'plain', label: 'Plain' },
          ]}
          value={plain ? 'plain' : 'realm'}
          onChange={(v) => setPlain(v === 'plain')}
        />
      </div>
    </div>
  );
}
