import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { NodeDialogState } from '@/features/structure/NodeDialog';

/** Something Ctrl+K can open again: a page by path, or a task by id. */
export interface RecentItem {
  key: string;
  label: string;
  detail?: string;
  to?: string;
  taskId?: string;
}

const MAX_RECENT = 6;

export interface ComposerContext {
  nodeId?: string;
  /** On a project page: new tasks join that project. */
  projectId?: string;
  /** "today": new tasks are due today (the Today page). */
  due?: 'today';
}

/** Per-device UI conveniences only (never user data — that lives in IndexedDB). */
interface UIState {
  sidebarCollapsed: boolean;
  /** Desktop sidebar width in px (drag its edge). */
  sidebarWidth: number;
  setSidebarWidth: (w: number) => void;
  expandedSections: string[];
  /** Home: the section map folded away (remembered on this device). */
  homeMapHidden: boolean;
  toggleHomeMap: () => void;
  /** Calendar layers switched off on this device (tasks, lists, gym, health). */
  calendarHidden: string[];
  toggleCalendarLayer: (key: string) => void;
  /** The "New task" sheet (phone ＋ button, sidebar button, N shortcut). */
  composerOpen: boolean;
  /** Where a new task goes by default, set by the page you're on (section page → that section). */
  composerContext: ComposerContext;
  /** Ctrl+K search & commands. */
  paletteOpen: boolean;
  /** Ctrl+K: what you opened or ran lately (this device only), newest first. */
  recent: RecentItem[];
  addRecent: (item: RecentItem) => void;
  /** Create/edit-section dialog (opened from the sidebar, section pages and Settings). */
  nodeDialog: NodeDialogState;
  /** Task editor: id of the task being edited. */
  editingTaskId: string | null;
  toggleSidebar: () => void;
  toggleSection: (key: string) => void;
  setComposerOpen: (open: boolean) => void;
  setComposerContext: (ctx: ComposerContext) => void;
  setPaletteOpen: (open: boolean) => void;
  setNodeDialog: (state: NodeDialogState) => void;
  setEditingTaskId: (id: string | null) => void;
  /** Page keys you remapped on this device (nav key -> letter); the rest use their defaults. */
  keyMap: Record<string, string>;
  /** Bind a letter to a page; null restores its default. */
  setPageKey: (navKey: string, key: string | null) => void;
  /** Experience, levels and achievements (on by default). Per device. */
  progression: boolean;
  setProgression: (on: boolean) => void;
  /** The one-time pointer to Feedback has been closed on this device. */
  feedbackTourSeen: boolean;
}

const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
  removeItem: (k: string) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
}));

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      sidebarWidth: 236,
      setSidebarWidth: (w) => set({ sidebarWidth: Math.round(Math.min(420, Math.max(200, w))) }),
      expandedSections: [],
      homeMapHidden: false,
      toggleHomeMap: () => set((s) => ({ homeMapHidden: !s.homeMapHidden })),
      calendarHidden: [],
      toggleCalendarLayer: (key) =>
        set((s) => ({
          calendarHidden: s.calendarHidden.includes(key)
            ? s.calendarHidden.filter((k) => k !== key)
            : [...s.calendarHidden, key],
        })),
      composerOpen: false,
      composerContext: {},
      paletteOpen: false,
      recent: [],
      nodeDialog: null,
      editingTaskId: null,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleSection: (key) =>
        set((s) => ({
          expandedSections: s.expandedSections.includes(key)
            ? s.expandedSections.filter((k) => k !== key)
            : [...s.expandedSections, key],
        })),
      setComposerOpen: (composerOpen) => set({ composerOpen }),
      setComposerContext: (composerContext) => set({ composerContext }),
      setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
      addRecent: (item) =>
        set((s) => ({ recent: [item, ...s.recent.filter((r) => r.key !== item.key)].slice(0, MAX_RECENT) })),
      setNodeDialog: (nodeDialog) => set({ nodeDialog }),
      setEditingTaskId: (editingTaskId) => set({ editingTaskId }),
      keyMap: {},
      setPageKey: (navKey, key) =>
        set((s) => {
          const keyMap = { ...s.keyMap };
          if (key) keyMap[navKey] = key.toLowerCase();
          else delete keyMap[navKey];
          return { keyMap };
        }),
      progression: true,
      setProgression: (progression) => set({ progression }),
      feedbackTourSeen: false,
    }),
    {
      name: 'pos-ui',
      storage: safeStorage,
      partialize: (s) => ({
        sidebarCollapsed: s.sidebarCollapsed,
        sidebarWidth: s.sidebarWidth,
        expandedSections: s.expandedSections,
        homeMapHidden: s.homeMapHidden,
        calendarHidden: s.calendarHidden,
        keyMap: s.keyMap,
        progression: s.progression,
        feedbackTourSeen: s.feedbackTourSeen,
        recent: s.recent,
      }),
    },
  ),
);
