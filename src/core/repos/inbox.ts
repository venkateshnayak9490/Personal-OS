import type { InboxItem } from '@/core/domain/types';
import { addPaper, papersList } from './collections';
import { createNote, saveNoteBody } from './notes';
import { createTask } from './tasks';
import { insert, patch, softDeleteBatch } from './write';

/** The Courier: ideas and links caught without filing them first (the synced `inbox` table). */

const URL_RE = /https?:\/\/\S+/i;

export async function captureIdea(text: string): Promise<InboxItem> {
  const t = text.trim();
  if (!t) throw new Error('Write the idea or paste a link first');
  const url = t.match(URL_RE)?.[0];
  return insert<InboxItem>('inbox', { text: t, kind: url ? 'link' : 'idea', ...(url && { url }) });
}

/** Still waiting to be sorted: not turned into anything, not deleted. */
export const isOpen = (i: InboxItem) => !i.deletedAt && !i.processedInto;

export type InboxTarget = 'task' | 'note' | 'paper';

/** Make the real record from an idea, and mark the idea as done with a link to what it became. */
export async function turnInto(item: InboxItem, into: InboxTarget): Promise<{ table: string; id: string }> {
  const firstLine = item.text.split('\n')[0]!.slice(0, 120).trim();
  // The first line becomes the title; the rest (if any) the body, so nothing is lost or repeated.
  const rest = item.text.slice(item.text.indexOf(firstLine) + firstLine.length).trim();
  let ref: { table: string; id: string };
  if (into === 'task') {
    ref = { table: 'tasks', id: (await createTask({ title: firstLine, description: rest || undefined })).id };
  } else if (into === 'note') {
    const n = await createNote({ title: firstLine });
    if (rest) {
      const doc = {
        type: 'doc',
        content: rest
          .split('\n')
          .map((line) => ({ type: 'paragraph', content: line ? [{ type: 'text', text: line }] : [] })),
      };
      await saveNoteBody(n.id, doc, rest);
    }
    ref = { table: 'notes', id: n.id };
  } else {
    const c = await papersList();
    ref = { table: 'records', id: (await addPaper(c.id, item.url ?? item.text)).record.id };
  }
  await patch<InboxItem>('inbox', item.id, { processedInto: ref });
  return ref;
}

export const deleteIdea = (id: string) => softDeleteBatch([{ tableName: 'inbox', id }]);
