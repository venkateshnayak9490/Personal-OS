import { useEffect, useRef } from 'react';
import { toast } from '@/app/toast';
import { useRealmProgress } from './use-realm-progress';

/** A notice when your realm level rises while you're here (not on opening the app, not after an Undo). */
export function LevelNotices() {
  const level = useRealmProgress()?.realm.level;
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (level === undefined) return;
    if (seen.current !== undefined && level > seen.current)
      toast(`Realm level ${level}. Earned by what you did.`);
    seen.current = level;
  }, [level]);
  return null;
}
