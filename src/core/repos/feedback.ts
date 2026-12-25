import type { Feedback } from '@/core/domain/types';
import { insert, patch, softDeleteBatch } from './write';

export const WHOLE_APP = 'Whole app';

export async function addFeedback(about: string, text: string): Promise<Feedback> {
  const t = text.trim();
  if (!t) throw new Error('Write what you’d change first');
  return insert<Feedback>('feedback', { about, text: t });
}

export const setFeedbackDone = (id: string, done: boolean) => patch<Feedback>('feedback', id, { done });

export const deleteFeedback = (id: string) => softDeleteBatch([{ tableName: 'feedback', id }]);

/** Plain text of the list, to paste into a message. */
export const feedbackText = (items: Feedback[]) => items.map((f) => `- ${f.about}: ${f.text}`).join('\n');
