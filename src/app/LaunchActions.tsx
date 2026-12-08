import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { nodePath } from '@/app/nav';
import { attempt, toast } from '@/app/toast';
import { useUIStore } from '@/app/ui-store';
import { logHealthEvent, undoHealthEvent } from '@/core/repos/life';
import { useNodeTree } from '@/features/structure/use-tree';

/**
 * App-icon shortcuts (long press the icon; manifest `shortcuts`) open "/?do=task|wake|workout|search";
 * a notification about a task opens "/?do=open&task=<id>".
 * The app icon itself opens "/?do=world": the world map, with the Quest Scroll open on the first launch
 * of the morning.
 * Each runs once, then the address goes back to plain Today (or the Gym page for a workout).
 */
const MORNING_KEY = 'pos-morning-scroll';
function firstMorningLaunch(): boolean {
  const now = new Date();
  if (now.getHours() >= 12) return false;
  try {
    if (localStorage.getItem(MORNING_KEY) === now.toDateString()) return false;
    localStorage.setItem(MORNING_KEY, now.toDateString());
  } catch {
    /* storage blocked: still open it */
  }
  return true;
}

export function LaunchActions() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tree = useNodeTree();
  const action = params.get('do');
  // Once per launch (React may run an effect twice in development).
  const ran = useRef(false);

  useEffect(() => {
    if (!action) {
      ran.current = false;
      return;
    }
    if (ran.current || (action === 'workout' && !tree)) return;
    ran.current = true;
    const ui = useUIStore.getState();
    if (action === 'task') ui.setComposerOpen(true);
    if (action === 'search') ui.setPaletteOpen(true);
    // From a notification: open that task.
    if (action === 'open' && params.get('task')) ui.setEditingTaskId(params.get('task'));
    if (action === 'wake')
      // Idempotent, so a repeated launch can't log twice.
      void attempt(async () => {
        const r = await logHealthEvent('wake');
        if (r.logged) toast(`Woke up at ${r.stamp.time}`, () => undoHealthEvent(r.date, 'wake', r.stamp.at));
        else toast('Wake-up is already logged for today');
      });
    const gym =
      action === 'workout' ? tree?.nodes.find((n) => n.moduleKey === 'fitness' && !n.deletedAt) : undefined;
    if (action === 'world') navigate(firstMorningLaunch() ? '/home?menu=scroll' : '/home', { replace: true });
    else if (gym) navigate(nodePath(gym.id), { replace: true });
    else setParams({}, { replace: true });
  }, [action, tree, navigate, setParams, params]);

  return null;
}
