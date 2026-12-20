import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useProfile } from '@/core/hooks';
import { FocusTimer } from '@/features/focus/FocusTimer';
import { VaultAutoLock } from '@/features/vault/VaultAutoLock';
import { AppLockGate } from '@/features/vault/AppLock';
import { SyncRunner } from '@/features/sync/SyncRunner';
import { Reminders } from '@/features/reminders/Reminders';
import { PushScheduler } from '@/features/reminders/PushScheduler';
import { AdaptRunner } from '@/features/adapt/AdjustDay';
import { NodeDialog } from '@/features/structure/NodeDialog';
import { TaskEditor } from '@/features/tasks/TaskEditor';
import { NewTaskSheet } from '@/features/tasks/TaskComposer';
import { markOpened, markSeen } from '@/features/reminders/AwayCard';
import { BottomNav } from './BottomNav';
import { CommandPalette } from './CommandPalette';
import { Sidebar } from './Sidebar';
import { LaunchActions } from './LaunchActions';
import { LevelNotices } from '@/features/progress/LevelNotices';
import { MenuOverlay } from './MenuOverlay';
import { Loading } from '@/components/ui';
import { Toaster } from './toast';
import { isNativeApp } from '@/lib/platform';
import { UpdatePrompt } from './UpdatePrompt';
import { useAndroidBack } from './android-back';
import { useAndroidSignIn } from '@/features/sync/android-signin';
import { useSystemThemeListener } from './theme';
import { useUIStore } from './ui-store';
import { cn } from '@/lib/cn';

const WIDE = ['/calendar', '/lists/', '/analytics'];

export function AppShell() {
  useSystemThemeListener();
  useAndroidBack();
  useAndroidSignIn();
  const { pathname } = useLocation();
  const profile = useProfile();
  const nodeDialog = useUIStore((s) => s.nodeDialog);
  const closeNodeDialog = useUIStore((s) => s.setNodeDialog);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Remember when the app was last open, so Today can list what came due while it was closed.
  useEffect(() => {
    void markOpened();
    const tick = setInterval(() => void markSeen(), 60_000);
    const onHide = () => document.visibilityState === 'hidden' && void markSeen();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  // Desktop: press N anywhere (outside a text field) to add a task.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ctrl+K / ⌘K works everywhere, even while typing.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const ui = useUIStore.getState();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      e.preventDefault();
      useUIStore.getState().setComposerOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Database still opening: the page skeleton (after a moment) instead of a blank screen.
  if (profile === undefined)
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] md:px-8 md:pt-8">
        <Loading />
      </div>
    );
  if (profile === null) return <Navigate to="/welcome" replace />;

  return (
    <AppLockGate>
      <div className="flex min-h-dvh">
        <Sidebar />
        <main
          id="main"
          className="realm-sky min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0"
        >
          <div
            className={cn(
              // From tablet up the page is a parchment sheet floating over the sky (realm-sheet).
              'realm-sheet mx-auto w-full px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(2.5rem+var(--reminders-h,0px))] md:w-[calc(100%-2rem)] md:px-8 md:pt-8',
              // Reading pages stay at the 1040px sheet; the calendar and list tables use the width.
              WIDE.some((p) => pathname.startsWith(p)) ? 'max-w-[1600px]' : 'max-w-[1040px]',
            )}
          >
            <Outlet />
          </div>
        </main>
        <BottomNav />
        <NewTaskSheet />
        <CommandPalette />
        <MenuOverlay />
        <LevelNotices />
        <TaskEditor />
        <NodeDialog state={nodeDialog} onClose={() => closeNodeDialog(null)} />
        <Reminders />
        <LaunchActions />
        <FocusTimer />
        <VaultAutoLock />
        <SyncRunner />
        <PushScheduler />
        <AdaptRunner />
        {!isNativeApp && <UpdatePrompt />}
        <Toaster />
      </div>
    </AppLockGate>
  );
}
