import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/core/db';
import { resetDb } from '@/test/db-reset';
import { captureIdea, deleteIdea, isOpen, turnInto } from './inbox';
import { listTrash, restoreFromTrash } from './trash';

beforeEach(resetDb);

describe('the Courier (inbox ideas)', () => {
  it('catches ideas and spots links', async () => {
    const idea = await captureIdea('  Try diffusion policy on the arm ');
    expect(idea).toMatchObject({ text: 'Try diffusion policy on the arm', kind: 'idea' });
    const link = await captureIdea('read https://arxiv.org/abs/2303.04137 later');
    expect(link).toMatchObject({ kind: 'link', url: 'https://arxiv.org/abs/2303.04137' });
    await expect(captureIdea('   ')).rejects.toThrow();
  });

  it('turns an idea into a task (first line the title, the rest its notes) and closes it', async () => {
    const i = await captureIdea('Email the lab\nask about GPU hours');
    const ref = await turnInto(i, 'task');
    expect(await db.tasks.get(ref.id)).toMatchObject({
      title: 'Email the lab',
      description: 'ask about GPU hours',
    });
    const after = (await db.inbox.get(i.id))!;
    expect(after.processedInto).toEqual({ table: 'tasks', id: ref.id });
    expect(isOpen(after)).toBe(false);
  });

  it('turns an idea into a note with its text as the body', async () => {
    const i = await captureIdea('Thesis outline\nch1 intro\nch2 method');
    const ref = await turnInto(i, 'note');
    expect(await db.notes.get(ref.id)).toMatchObject({
      title: 'Thesis outline',
      text: 'ch1 intro\nch2 method',
    });
  });

  it('deleting sends an idea to Trash, where it can be restored', async () => {
    const i = await captureIdea('maybe later');
    const batch = await deleteIdea(i.id);
    expect((await listTrash()).map((e) => e.root.id)).toEqual([i.id]);
    await restoreFromTrash(batch!);
    expect(isOpen((await db.inbox.get(i.id))!)).toBe(true);
  });
});
