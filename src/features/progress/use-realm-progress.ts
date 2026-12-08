import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useUIStore } from '@/app/ui-store';
import { db } from '@/core/db';
import { computeProgress, type RealmProgress } from '@/core/domain/xp';

/** Your realm's progress, recomputed whenever a record changes; undefined while loading or when switched off. */
export function useRealmProgress(): RealmProgress | undefined {
  const on = useUIStore((s) => s.progression);
  const input = useLiveQuery(async () => {
    if (!on) return undefined;
    const [nodes, tasks, habits, habitLogs, focus, workouts, writing, reviews, journal, chapters] =
      await Promise.all([
        db.nodes.toArray(),
        db.tasks.where('status').equals('completed').toArray(),
        db.habits.toArray(),
        db.habitLogs.toArray(),
        db.focusSessions.toArray(),
        db.workoutSessions.toArray(),
        db.writingLogs.toArray(),
        db.reviews.toArray(),
        db.journalEntries.toArray(),
        db.thesisChapters.toArray(),
      ]);
    return { nodes, tasks, habits, habitLogs, focus, workouts, writing, reviews, journal, chapters };
  }, [on]);
  return useMemo(() => (input ? computeProgress(input) : undefined), [input]);
}
