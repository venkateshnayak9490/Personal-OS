import { useEffect, useRef } from 'react';
import { toast } from '@/app/toast';
import { useProgress } from './use-progress';

/** A notice when your level rises while you're here (not on opening the app, not after an Undo). */
export function LevelNotices() {
  const level = useProgress()?.overall.level;
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (level === undefined) return;
    if (seen.current !== undefined && level > seen.current) toast(`Level ${level}. Earned by what you did.`);
    seen.current = level;
  }, [level]);
  return null;
}
