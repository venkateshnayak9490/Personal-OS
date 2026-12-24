import { Check } from 'lucide-react';
import { BlockHeader } from '@/components/ui';
import { ATTRIBUTE_INFO, ATTRIBUTES, XP, type Level } from '@/core/domain/xp';
import { useNodeTree } from '@/features/structure/use-tree';
import { cn } from '@/lib/cn';
import { useProgress } from './use-progress';

function Bar({ l, className }: { l: Level; className?: string }) {
  return (
    <span
      role="meter"
      aria-valuemin={0}
      aria-valuemax={l.need}
      aria-valuenow={l.into}
      aria-valuetext={`${l.into} of ${l.need} to level ${l.level + 1}`}
      className={cn('bg-surface-2 block h-1.5 overflow-hidden rounded-full', className)}
    >
      <span
        className="bg-accent block h-full rounded-full"
        style={{ width: `${(l.into / l.need) * 100}%` }}
      />
    </span>
  );
}

const RULES: [string, string][] = [
  ['A task completed', `${XP.task}`],
  ['A habit day done', `${XP.habitDay}`],
  ['Every 5 minutes of focus', `${XP.focusPer5Min}`],
  ['A workout ended', `${XP.workout}`],
  ['Every 100 thesis words added', `${XP.writingPer100Words}`],
  ['A review written', `${XP.review}`],
  ['A journal day written', `${XP.journalDay}`],
];

/**
 * Your level, over the Analytics numbers: six attributes, section levels, habit ranks and achievements,
 * all recalculated from what you did.
 */
export function LevelSheet() {
  const p = useProgress();
  const tree = useNodeTree();
  if (!p) return null;
  const sections = tree?.visibleTree ?? [];

  return (
    <section aria-labelledby="level-heading" className="mb-10">
      <h2 id="level-heading" className="sr-only">
        Your level
      </h2>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="text-muted text-[13px]">Level</p>
          <p className="font-display text-[44px] leading-none font-semibold tabular-nums">
            {p.overall.level}
          </p>
        </div>
        <div className="min-w-48 flex-1">
          <Bar l={p.overall} className="h-2" />
          <p className="text-meta text-muted mt-1.5 tabular-nums">
            {p.overall.xp} experience · {p.overall.need - p.overall.into} to level {p.overall.level + 1}
          </p>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-3">
        {ATTRIBUTES.map((a) => {
          const l = p.attributes[a];
          return (
            <li key={a} className="border-line bg-surface rounded-xl border px-3.5 py-3">
              <p className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[16px] font-semibold">{ATTRIBUTE_INFO[a].name}</span>
                <span className="tabular-nums">{l.level}</span>
              </p>
              <Bar l={l} className="mt-2" />
              <p className="text-meta text-muted mt-1.5">{ATTRIBUTE_INFO[a].from}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 grid gap-x-8 gap-y-8 lg:grid-cols-2">
        <div>
          <BlockHeader title="Sections" />
          <ul className="divide-line divide-y">
            {sections.map((r) => {
              const l = p.sections.get(r.node.id) ?? { level: 1, xp: 0, into: 0, need: 50 };
              return (
                <li key={r.node.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{r.node.title}</span>
                  <Bar l={l} className="w-24" />
                  <span className="w-14 text-right tabular-nums">Lv {l.level}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <BlockHeader title="Habits" />
          {p.skills.length === 0 ? (
            <p className="text-muted">Habits rank up as you keep them.</p>
          ) : (
            <ul className="divide-line divide-y">
              {p.skills.map((s) => (
                <li key={s.habit.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{s.habit.title}</span>
                  <span className="text-meta text-muted tabular-nums">
                    {s.days} {s.days === 1 ? 'day' : 'days'}
                    {s.next && ` · next rank at ${s.next}`}
                  </span>
                  <span className="font-display w-24 text-right">{s.rank ?? 'Not yet'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-8">
        <BlockHeader title="Achievements" />
        <ul className="grid gap-2 sm:grid-cols-2">
          {p.achievements.map((a) => (
            <li
              key={a.id}
              className={cn(
                'border-line flex items-start gap-3 rounded-xl border px-3.5 py-2.5',
                !a.done && 'text-muted',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                  a.done ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong',
                )}
              >
                {a.done && <Check className="size-3.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block font-medium', a.done && 'text-fg')}>
                  {a.title}
                  <span className="sr-only">{a.done ? ', earned' : ', not yet'}</span>
                </span>
                <span className="text-meta block">{a.how}</span>
              </span>
              {!a.done && a.progress && (
                <span className="text-meta tabular-nums">
                  {a.progress[0]}/{a.progress[1]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <details className="text-meta text-muted mt-5">
        <summary className="hover:text-fg cursor-pointer">How experience is counted</summary>
        <p className="mt-2">
          Only what really happened: skipped, cancelled and unfinished things give nothing, and Undo takes
          experience back. Everything is recalculated from your records, so it can’t be farmed.
        </p>
        <dl className="mt-2 grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-0.5">
          {RULES.map(([what, xp]) => (
            <div key={what} className="contents">
              <dt>{what}</dt>
              <dd className="text-right tabular-nums">{xp}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
