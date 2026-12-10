import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { lazy, Suspense, useCallback, useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Sheet } from '@/components/Sheet';
import { Button, Loading } from '@/components/ui';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { FocusPage } from '@/pages/FocusPage';
import { InboxPage } from '@/pages/InboxPage';
import { NotesPage } from '@/pages/NotesPage';
import { PeoplePage } from '@/pages/PeoplePage';
import { TasksPage } from '@/pages/TasksPage';
import { TrashPage } from '@/pages/TrashPage';
import { SagePanel } from '@/features/sage/SagePanel';
import { GameMenuPanel } from './GameMenu';
import { GAME_MENUS, keyFor, menuForKey, PANELS, type GameMenu, type Panel } from './menus';
import { useNodeTree } from '@/features/structure/use-tree';
import { hotbarOf } from '@/features/world/realm';
import { allNavItems, nodePath } from './nav';
import { useUIStore } from './ui-store';

const CalendarPage = lazy(() => import('@/pages/CalendarPage'));

/** The existing pages, reused as they are inside the menu frame. */
const PAGES: Record<string, () => ReactNode> = {
  dashboard: () => <DashboardPage />,
  tasks: () => <TasksPage />,
  inbox: () => <InboxPage />,
  sage: () => <SagePanel />,
  notes: () => <NotesPage />,
  calendar: () => (
    <Suspense fallback={<Loading />}>
      <CalendarPage />
    </Suspense>
  ),
  analytics: () => <AnalyticsPage />,
  people: () => <PeoplePage />,
  focus: () => <FocusPage />,
  trash: () => <TrashPage />,
  game: () => <GameMenuPanel />,
};

const pathOf = (m: GameMenu) => allNavItems().find((i) => i.key === m.navKey)?.path ?? '/';
const plainTitle = (m: GameMenu | Panel) =>
  ('plain' in m && m.plain) || allNavItems().find((i) => i.key === m.navKey)?.title || '';

/** Typing in a field, or another dialog on top: menu keys stay out of the way. */
function keyBlocked(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (el?.closest('input, textarea, select, [contenteditable="true"]')) return true;
  const dialog = el?.closest('[role="dialog"], [role="alertdialog"]');
  return !!dialog && !dialog.hasAttribute('data-game-menu');
}

/** The game menu open over the page (`?menu=` on the current URL), and its single-letter keys. */
export function MenuOverlay() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const keyMap = useUIStore((s) => s.keyMap);
  const tree = useNodeTree();
  const id = params.get('menu');
  const open: GameMenu | Panel | undefined =
    GAME_MENUS.find((m) => !m.place && m.id === id) ?? PANELS.find((p) => p.id === id);

  const close = useCallback(() => {
    // Opened by a key: step back, so Back after closing doesn't reopen it. Opened from a link: just drop it.
    if ((location.state as { menu?: boolean } | null)?.menu) navigate(-1);
    else
      setParams(
        (p) => {
          p.delete('menu');
          return p;
        },
        { replace: true },
      );
  }, [location.state, navigate, setParams]);

  const toggle = useCallback(
    (m: GameMenu) => {
      if (m.place) return navigate(pathOf(m));
      if (open?.id === m.id || location.pathname === pathOf(m)) return open ? close() : undefined;
      const search = new URLSearchParams(params);
      search.set('menu', m.id);
      // Switching menus replaces the entry, so one Back always leaves the menus.
      navigate({ search: search.toString() }, { replace: !!open, state: { menu: true } });
    },
    [open, location.pathname, params, navigate, close],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || keyBlocked(e.target)) return;
      // Esc: in a location, back to the map; on the map, the game menu. A dialog or popover that closed on
      // this Esc already took it.
      if (e.key === 'Escape') {
        if (e.defaultPrevented || open) return;
        if (/^\/(s\/|goals|reviews|habits|vault)/.test(location.pathname))
          navigate('/home', { viewTransition: true });
        else if (location.pathname === '/home') navigate({ search: '?menu=game' }, { state: { menu: true } });
        return;
      }
      // 1-9: fast travel to the buildings on the map, in map order.
      const travel =
        /^[1-9]$/.test(e.key) && tree ? hotbarOf(tree.visibleTree)[Number(e.key) - 1] : undefined;
      if (travel) {
        e.preventDefault();
        return navigate(nodePath(travel.id), { viewTransition: true });
      }
      const m = menuForKey(e.key, keyMap);
      if (!m) return;
      e.preventDefault();
      toggle(m);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyMap, toggle, tree, navigate, open, location.pathname]);

  return (
    <Sheet
      open={!!open}
      onOpenChange={(o) => !o && close()}
      title={open?.title ?? ''}
      description={open ? plainTitle(open) : undefined}
      variant="menu"
      bare
    >
      {open && (
        <>
          {/* The menu's world name and its plain name, over the page's own title, with its key. */}
          <div className="text-muted mb-4 flex items-center gap-2 pt-1">
            <svg aria-hidden viewBox="0 0 10 10" className="text-gold size-2.5 shrink-0">
              <path d="M5 0 10 5 5 10 0 5z" fill="currentColor" />
            </svg>
            <span className="font-display text-fg text-[15px] font-semibold tracking-wide">{open.title}</span>
            <span className="text-meta">{plainTitle(open)}</span>
            <kbd className="border-line-strong rounded-sm border px-1.5 font-sans text-[11px] max-md:hidden">
              {'defaultKey' in open ? keyFor(open, keyMap).toUpperCase() : 'Esc'}
            </kbd>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Close" className="-mr-2 ml-auto">
                <X className="size-[18px]" />
              </Button>
            </Dialog.Close>
          </div>
          {PAGES[open.navKey]?.()}
        </>
      )}
    </Sheet>
  );
}
