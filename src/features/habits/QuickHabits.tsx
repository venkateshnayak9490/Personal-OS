import { startOfWeek } from 'date-fns';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { attempt } from '@/app/toast';
import { useNow } from '@/app/use-now';
import { BlockHeader, Button, StatusMark } from '@/components/ui';
import { useHabitLogs, useHabits, useProfile, useWorkouts } from '@/core/hooks';
import { isFinished } from '@/core/domain/fitness';
import { isScheduled, logsByDate, targetLabel, weekProgress } from '@/core/domain/progress';
import { toLocalDate } from '@/core/domain/tasks';
import type { Habit, HabitLog } from '@/core/domain/types';
import { setHabitLog } from '@/core/repos/plans';
import { GymPlanLine } from '@/features/life/GymToday';
import { SkipReasonSheet } from './habit-ui';

/**
 * Home: today's habits and what to do about them. They are set up on the Habits page; both write the
 * same day log, so an action here shows there at once.
 */
export function QuickHabits() {
  const habits = useHabits();
  const workouts = useWorkouts();
  const weekStartsOn = useProfile()?.weekStartsOn ?? 1;
  const now = useNow();
  const today = toLocalDate(now);
  const logs = useHabitLogs(toLocalDate(startOfWeek(now, { weekStartsOn }).getTime()));
  if (!habits || !logs || !workouts) return null;

  const training = workouts.some((w) => w.date === today && !isFinished(w));
  const rows = habits
    .filter((h) => !h.archivedAt)
    .map((habit) => {
      const byDate = logsByDate(logs, habit.id);
      return { habit, log: byDate.get(today), week: weekProgress(habit, byDate, today, weekStartsOn) };
    })
    // Off the plan today, but logged or being trained anyway: still today's.
    .filter(({ habit: h, log }) => isScheduled(h, today) || log || (h.source === 'gym' && training));
  const done = rows.filter((r) => r.log?.status === 'done').length;

  return (
    <section aria-labelledby="quick-habits-heading" className="mb-10">
      <BlockHeader
        id="quick-habits-heading"
        title="Quick habits"
        action={
          <>
            {rows.length > 0 && (
              <span className="mr-2">
                {done} of {rows.length} done
              </span>
            )}
            <Link to="/habits" className="hover:text-fg">
              {habits.length ? 'Manage' : 'Set up habits'}
            </Link>
          </>
        }
      />
      {rows.length === 0 ? (
        <p className="text-muted py-2.5 text-sm">
          {habits.length ? 'No habits scheduled today.' : 'Habits you set up show here on their days.'}
        </p>
      ) : (
        <ul className="divide-line divide-y">
          {rows.map((r) => (
            <Row
              key={r.habit.id}
              habit={r.habit}
              log={r.log}
              today={today}
              week={r.habit.target.type === 'perWeek' ? `${r.week.done} of ${r.week.target} this week` : ''}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ habit, log, today, week }: { habit: Habit; log?: HabitLog; today: string; week: string }) {
  const [skipping, setSkipping] = useState(false);
  const gym = habit.source === 'gym';
  const set = (...args: [status: 'done' | 'skipped' | null, note?: string]) =>
    void attempt(() => setHabitLog(habit.id, today, ...args));
  return (
    <li className="space-y-1.5 py-2.5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{habit.title}</p>
          {!gym && (
            <p className="text-meta text-muted">
              {log ? (
                <>
                  <StatusMark mark={log.status} />{' '}
                  {log.status === 'done'
                    ? 'Done'
                    : log.status === 'rest'
                      ? 'Rest day'
                      : `${log.status === 'missed' ? 'Missed' : 'Skipped'}${log.note ? `: ${log.note}` : ''}`}
                </>
              ) : (
                [week || targetLabel(habit, today), habit.remindAt].filter(Boolean).join(', ')
              )}
            </p>
          )}
        </div>
        {log
          ? // A finished workout is undone in Gym (delete it or clear its end), not by hiding the tick.
            !(gym && log.status === 'done' && log.workoutId) && (
              <Button
                size="sm"
                variant="ghost"
                className="max-md:h-11"
                aria-label={`Undo ${habit.title}`}
                onClick={() => set(null)}
              >
                Undo
              </Button>
            )
          : !gym && (
              <span className="flex shrink-0 gap-1">
                <Button
                  size="sm"
                  className="max-md:h-11"
                  aria-label={`Done: ${habit.title}`}
                  onClick={() => set('done')}
                >
                  <Check className="size-3.5" /> Done
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="max-md:h-11"
                  aria-label={`Skip ${habit.title}`}
                  onClick={() => setSkipping(true)}
                >
                  Skip
                </Button>
              </span>
            )}
      </div>
      {gym && <GymPlanLine habit={habit} />}
      {skipping && (
        <SkipReasonSheet
          habit={habit}
          dayLabel="Today"
          onSkip={(reason) => set('skipped', reason)}
          onClose={() => setSkipping(false)}
        />
      )}
    </li>
  );
}
