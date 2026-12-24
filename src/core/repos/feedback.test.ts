import { beforeEach, expect, it } from 'vitest';
import { db } from '@/core/db';
import { resetDb } from '@/test/db-reset';
import { addFeedback, deleteFeedback, feedbackText, setFeedbackDone, WHOLE_APP } from './feedback';
import { listTrash, restoreFromTrash } from './trash';

beforeEach(resetDb);

it('feedback: saved, marked done, copied as text, and restorable from Trash', async () => {
  await expect(addFeedback(WHOLE_APP, '  ')).rejects.toThrow();
  const a = await addFeedback('Habits', ' Bigger buttons ');
  const b = await addFeedback(WHOLE_APP, 'Faster start');
  expect(feedbackText([a, b])).toBe('- Habits: Bigger buttons\n- Whole app: Faster start');
  await setFeedbackDone(a.id, true);
  expect((await db.feedback.get(a.id))!.done).toBe(true);
  const batch = await deleteFeedback(b.id);
  expect((await listTrash()).map((e) => e.root.id)).toEqual([b.id]);
  await restoreFromTrash(batch!);
  expect((await db.feedback.get(b.id))!.deletedAt).toBeUndefined();
});
