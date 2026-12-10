import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/routes';
import { db } from '@/core/db';
import { createNoteFromText, splitText } from '@/core/repos/notes';
import { resetDb } from '@/test/db-reset';

beforeEach(resetDb);

const open = (kind: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [`/capture?kind=${kind}`] });
  render(<RouterProvider router={router} />);
  return router;
};

describe('note from text', () => {
  it('uses the first line as the title and keeps the rest as the body', async () => {
    expect(splitText('  Plan\nline one\n\nline two ')).toEqual({
      title: 'Plan',
      body: 'line one\n\nline two',
    });
    const n = await createNoteFromText('Plan\nline one');
    expect(n.title).toBe('Plan');
    expect((await db.notes.get(n.id))?.text).toBe('line one');
  });
});

describe('quick capture (/capture)', () => {
  it('saves an idea on Enter, with no app frame around it', async () => {
    open('idea');
    const box = await screen.findByRole('textbox', { name: 'Idea or link' });
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull();
    await userEvent.type(box, 'Read the RT-2 paper{Enter}');
    expect(await screen.findByText('Saved to the Inbox')).toBeInTheDocument();
    expect((await db.inbox.toArray()).map((i) => i.text)).toEqual(['Read the RT-2 paper']);
  });

  it('a note takes several lines and saves on Ctrl+Enter', async () => {
    open('note');
    const box = await screen.findByRole('textbox', { name: 'Note' });
    await userEvent.type(box, 'Meeting{Enter}Ask about the dataset');
    expect(await db.notes.count()).toBe(0);
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(async () => expect((await db.notes.toArray())[0]?.title).toBe('Meeting'));
  });

  it('a task is read like the New task box and goes to the Inbox', async () => {
    open('task');
    await userEvent.type(await screen.findByRole('textbox', { name: /task/i }), 'Email adviser !high{Enter}');
    await waitFor(async () =>
      expect((await db.tasks.toArray())[0]).toMatchObject({ title: 'Email adviser' }),
    );
  });

  it('offers its own small app to install, and gives the main app its manifest back on leaving', async () => {
    const link = Object.assign(document.createElement('link'), {
      rel: 'manifest',
      href: '/manifest.webmanifest',
    });
    document.head.append(link);
    const router = open('idea');
    await screen.findByRole('textbox', { name: 'Idea or link' });
    expect(link.getAttribute('href')).toBe('/capture.webmanifest');
    await router.navigate('/welcome');
    await waitFor(() => expect(link.getAttribute('href')).toBe('/manifest.webmanifest'));
    link.remove();
  });

  it('switches kind with the tabs', async () => {
    const router = open('task');
    await userEvent.click(await screen.findByRole('tab', { name: /Idea/ }));
    expect(router.state.location.search).toBe('?kind=idea');
    expect(await screen.findByRole('textbox', { name: 'Idea or link' })).toBeInTheDocument();
  });
});
