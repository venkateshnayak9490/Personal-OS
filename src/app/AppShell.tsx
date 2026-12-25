import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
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
import { allNavItems } from './nav';
import { shortcutForKey } from './shortcuts';
import { Sidebar } from './Sidebar';
import { LaunchActions } from './LaunchActions';
import { FeedbackTour } from '@/features/feedback/FeedbackTour';
import { LevelNotices } from '@/features/progress/LevelNotices';
import { Loading } from '@/components/ui';
import { Toaster } from './toast';
import { isNativeApp } from '@/lib/platform';
import { UpdatePrompt } from './UpdatePrompt';
import { useAndroidBack } from './android-back';
import { useNativeSignIn } from '@/features/sync/native-signin';
import { useSystemThemeListener } from './theme';
import { useUIStore } from './ui-store';
import { cn } from '@/lib/cn';

const WIDE = ['/calendar', '/lists/', '/analytics'];

export function AppShell() {
  useSystemThemeListener();
  useAndroidBack();
  useNativeSignIn();
  const { pathname } = useLocation();
  const navigate = useNavigate();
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

  // Desktop: N adds a task and the page keys jump to a page, anywhere outside a text field or dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ctrl+K / ⌘K works everywhere, even while typing.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const ui = useUIStore.getState();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const ui = useUIStore.getState();
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        return ui.setComposerOpen(true);
      }
      const page = shortcutForKey(e.key, ui.keyMap);
      const to = page && allNavItems().find((i) => i.key === page.navKey)?.path;
      if (!to) return;
      e.preventDefault();
      void navigate(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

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
        <main id="main" className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
          <div
            className={cn(
              'mx-auto w-full px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(2.5rem+var(--reminders-h,0px))] md:px-8 md:pt-8',
              // Reading pages stay at 1040px; the calendar and list tables use the width.
              WIDE.some((p) => pathname.startsWith(p)) ? 'max-w-[1600px]' : 'max-w-[1040px]',
            )}
          >
            <Outlet />
          </div>
        </main>
        <BottomNav />
        <NewTaskSheet />
        <CommandPalette />
        <LevelNotices />
        <TaskEditor />
        <NodeDialog state={nodeDialog} onClose={() => closeNodeDialog(null)} />
        <Reminders />
        <LaunchActions />
        <FeedbackTour />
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
