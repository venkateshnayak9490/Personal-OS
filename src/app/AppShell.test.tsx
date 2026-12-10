import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/core/db';
import { completeOnboarding, updateProfileSettings } from '@/core/repos/profile';
import { createTask } from '@/core/repos/tasks';
import { resetDb } from '@/test/db-reset';
import { allNavItems } from './nav';
import { routes } from './routes';
import { PLAIN_STORAGE_KEY, THEME_STORAGE_KEY, useThemeStore } from './theme';
import { useToasts } from './toast';
import { useUIStore } from './ui-store';

beforeAll(() => {
  // jsdom lacks matchMedia; default to a wide (desktop) screen.
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('min-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
  window.scrollTo = () => {};
});

beforeEach(resetDb);

// Stores are module-level singletons; reset so state doesn't leak between tests.
afterEach(() => {
  useUIStore.setState({
    composerOpen: false,
    composerContext: {},
    nodeDialog: null,
    editingTaskId: null,
    expandedSections: [],
    keyMap: {},
    paletteOpen: false,
    recent: [],
  });
  useToasts.setState({ toasts: [] });
});

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const onboard = () =>
  completeOnboarding({
    profileTypes: ['researcher'],
    displayName: 'Venkatesh',
    personalization: { researchTopics: ['Physical AI'], courses: ['SMAI'] },
    timezone: 'Asia/Kolkata',
  });

describe('first run', () => {
  it('asks two optional questions, then suggests the rest on Today', async () => {
    const router = renderAt('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/What should we call you/), 'Venkatesh');
    await user.click(screen.getByRole('button', { name: /Researcher/ }));
    await user.click(screen.getByRole('button', { name: 'Get started' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByRole('heading', { level: 1, name: /Venkatesh/ })).toBeInTheDocument();
    const titles = (await db.nodes.toArray()).map((n) => n.title);
    expect(titles).toEqual(expect.arrayContaining(['Work', 'Research', 'Coursework', 'Self-Improvement']));

    // The setup checklist adds research areas as sub-sections of Research.
    const checklist = await screen.findByRole('region', { name: 'Finish setting up' });
    await user.type(
      within(checklist).getByLabelText(/e\.g\. Physical AI/),
      'Physical AI, Robot learning{Enter}',
    );
    await waitFor(async () => {
      const nodes = await db.nodes.toArray();
      const research = nodes.find((n) => n.title === 'Research')!;
      expect(nodes.filter((n) => n.parentId === research.id).map((n) => n.title)).toEqual([
        'Physical AI',
        'Robot learning',
      ]);
    });
  });

  it('works with no answers at all', async () => {
    const router = renderAt('/welcome');
    await userEvent.click(await screen.findByRole('button', { name: 'Get started' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect((await db.profile.toArray())[0]?.profileTypes).toEqual(['other']);
  });
});

describe('app shell (after onboarding)', () => {
  beforeEach(async () => {
    await onboard();
  });

  it('shows the sections from the database in the sidebar', async () => {
    renderAt('/');
    const sidebar = await screen.findByRole('complementary', { name: 'Main navigation' });
    for (const name of ['Work', 'Self-Improvement', 'Personal Life', 'Miscellaneous'])
      expect(await within(sidebar).findByRole('link', { name })).toBeInTheDocument();
  });

  it('every fixed page renders a heading (no dead links)', async () => {
    for (const item of allNavItems()) {
      const { unmount } = render(
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: [item.path] })} />,
      );
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
      unmount();
    }
    // Renders every page in turn: about 3 s alone, slower when the whole suite runs in parallel.
  }, 15_000);

  it('adds a task in a section, completes it with undo, and logs history', async () => {
    const research = (await db.nodes.toArray()).find((n) => n.moduleKey === 'research')!;
    renderAt(`/s/${research.id}`);
    const user = userEvent.setup();
    // A section's tasks are an outline: type a line and press Enter.
    const line = (await screen.findAllByLabelText('New line')).at(-1)!;
    await user.type(line, 'Read RT-2 paper{Enter}');
    const check = await screen.findByRole('checkbox', { name: 'Complete Read RT-2 paper' });
    await user.click(check);
    await waitFor(async () => expect((await db.tasks.toArray())[0]?.status).toBe('completed'));
    // Undo the most recent toast ("Marked complete").
    const undos = await screen.findAllByRole('button', { name: /Undo/ });
    await user.click(undos.at(-1)!);
    await waitFor(async () => expect((await db.tasks.toArray())[0]?.status).toBe('not_started'));
    const actions = (await db.activityLog.where('entityTable').equals('tasks').toArray()).map(
      (l) => l.action,
    );
    expect(actions).toEqual(['created', 'completed', 'reopened']);
  });

  it('creates a new section from the sidebar', async () => {
    renderAt('/');
    const user = userEvent.setup();
    const sidebar = await screen.findByRole('complementary', { name: 'Main navigation' });
    await user.click(within(sidebar).getByRole('button', { name: 'New section' }));
    await user.type(await screen.findByLabelText('Name'), 'Robotics Lab');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(await within(sidebar).findByRole('link', { name: 'Robotics Lab' })).toBeInTheDocument();
  });

  it('adds a task from the New task sheet into the section you are on', async () => {
    const research = (await db.nodes.toArray()).find((n) => n.title === 'Research')!;
    renderAt(`/s/${research.id}`);
    const user = userEvent.setup();
    const sidebar = await screen.findByRole('complementary', { name: 'Main navigation' });
    await screen.findByRole('heading', { level: 1, name: 'Research' });
    await user.click(within(sidebar).getByRole('button', { name: 'New task' }));
    const sheet = await screen.findByRole('dialog', { name: 'New task' });
    await user.type(within(sheet).getByLabelText('New task title'), 'Draft lit review{Enter}');
    await waitFor(async () => expect((await db.tasks.toArray())[0]?.nodeId).toBe(research.id));
    expect(await within(sheet).findByText(/Added to Research/)).toBeInTheDocument();
  });

  it('All Tasks: a new task goes to the filtered section and stays visible', async () => {
    const research = (await db.nodes.toArray()).find((n) => n.title === 'Research')!;
    renderAt('/tasks');
    const user = userEvent.setup();
    const filter = await screen.findByLabelText('Filter by section');
    await within(filter).findByRole('option', { name: /Research/ });
    await user.selectOptions(filter, research.id);
    await user.type(screen.getByLabelText('New task title'), 'Filtered task{Enter}');
    const main = screen.getByRole('main');
    expect(await within(main).findByText('Filtered task')).toBeInTheDocument();
    expect((await db.tasks.toArray())[0]?.nodeId).toBe(research.id);
  });

  it('N opens the New task sheet on desktop', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.keyboard('n');
    expect(await screen.findByRole('dialog', { name: 'New task' })).toBeInTheDocument();
  });

  it('menu keys open pages over the current one, switch, and close; never while typing', async () => {
    const router = renderAt('/tasks');
    const user = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'All Tasks' });

    await user.keyboard('q');
    const scroll = await screen.findByRole('dialog', { name: 'Quest Scroll' });
    expect(router.state.location.search).toBe('?menu=scroll');
    expect(scroll).toHaveAccessibleDescription('Today'); // the plain name beside the world name

    await user.keyboard('i'); // switches menus in place
    expect(await screen.findByRole('dialog', { name: 'Courier' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?menu=courier');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/tasks');
    expect(router.state.location.search).toBe('');

    // Typing a Q in a field types it.
    await user.type(screen.getByLabelText('New task title'), 'q');
    expect(screen.queryByRole('dialog', { name: 'Quest Scroll' })).not.toBeInTheDocument();
    // On its own page a key does nothing.
    await user.click(document.body);
    await user.keyboard('l');
    expect(screen.queryByRole('dialog', { name: 'Quest Log' })).not.toBeInTheDocument();
  });

  it('Home shows your sections as places on the map; 1 travels to the first building', async () => {
    const router = renderAt('/home');
    const map = await screen.findByRole('region', { name: 'World map' });
    expect(await within(map).findByRole('link', { name: /^Research, Laboratory/ })).toBeInTheDocument();
    expect(within(map).getByRole('navigation', { name: 'Action bar' })).toBeInTheDocument();
    await userEvent.keyboard('1');
    const research = (await db.nodes.toArray()).find((n) => n.title === 'Research')!;
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${research.id}`));
  });

  it('a building opens as a location with its noticeboard; Esc goes back to the map', async () => {
    const research = (await db.nodes.toArray()).find((n) => n.title === 'Research')!;
    const router = renderAt(`/s/${research.id}`);
    expect(await screen.findByText('Laboratory')).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Noticeboard' })).toHaveTextContent(
      'Nothing waiting here',
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
  });

  it('Esc on the map opens the game menu; Lost & Found opens from it', async () => {
    renderAt('/home');
    await screen.findByRole('region', { name: 'World map' });
    await userEvent.keyboard('{Escape}');
    const menu = await screen.findByRole('dialog', { name: 'Game menu' });
    expect(within(menu).getByRole('button', { name: /Save backup/ })).toBeInTheDocument();
    await userEvent.click(within(menu).getByRole('link', { name: /Lost & Found/ }));
    expect(await screen.findByRole('dialog', { name: 'Lost & Found' })).toHaveAccessibleDescription('Trash');
  });

  it('the Sage is off until you turn it on, then shows exactly what would be sent', async () => {
    renderAt('/home');
    await screen.findByRole('region', { name: 'World map' });
    await userEvent.keyboard('{Escape}');
    const menu = await screen.findByRole('dialog', { name: 'Game menu' });
    await userEvent.click(within(menu).getByRole('link', { name: /Ask the Sage/ }));
    const sage = await screen.findByRole('dialog', { name: 'The Sage' });
    expect(sage).toHaveTextContent('off until you turn it on');

    // On, with only Work allowed: a Work task is listed, a Personal Life one is not.
    const roots = (await db.nodes.toArray()).filter((n) => !n.parentId);
    const work = roots.find((n) => n.title === 'Work')!;
    const life = roots.find((n) => n.title === 'Personal Life')!;
    await createTask({ title: 'Draft thesis intro', nodeId: work.id });
    await createTask({ title: 'Thesis gift for mum', nodeId: life.id });
    await updateProfileSettings({ ai: { enabled: true, areas: [work.id] } });
    await userEvent.type(await within(sage).findByRole('textbox', { name: 'Your question' }), 'thesis');
    expect(await within(sage).findByText(/Task: "Draft thesis intro"/)).toBeInTheDocument();
    expect(within(sage).queryByText(/Thesis gift/)).toBeNull();
    // No sync in tests: nothing can be sent.
    expect(within(sage).getByRole('button', { name: /Ask the Sage/ })).toBeDisabled();
  });

  it('the Character sheet shows your realm level, and Settings can turn progression off', async () => {
    renderAt('/analytics');
    expect(await screen.findByRole('region', { name: 'Character sheet' })).toHaveTextContent('Realm level');
    useUIStore.getState().setProgression(false);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Character sheet' })).toBeNull());
    useUIStore.getState().setProgression(true);
  });

  it('M goes to the map (Home) as a place', async () => {
    const router = renderAt('/tasks');
    await screen.findByRole('heading', { level: 1, name: 'All Tasks' });
    await userEvent.keyboard('m');
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
  });

  it('shows a not-found page for unknown routes', async () => {
    renderAt('/nope');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('switches theme from Settings and remembers it', async () => {
    renderAt('/settings/general');
    await userEvent.click(await screen.findByRole('radio', { name: 'Light' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(useThemeStore.getState().theme).toBe('dark');
  });

  it('switches to Plain view (no sky backdrop) and back', async () => {
    renderAt('/settings/general');
    await userEvent.click(await screen.findByRole('radio', { name: 'Plain' }));
    expect(document.documentElement.classList.contains('plain')).toBe(true);
    expect(localStorage.getItem(PLAIN_STORAGE_KEY)).toBe('1');
    await userEvent.click(screen.getByRole('radio', { name: 'Realm' }));
    expect(document.documentElement.classList.contains('plain')).toBe(false);
    expect(useThemeStore.getState().plain).toBe(false);
  });
});

describe('spellbook (Ctrl+K)', () => {
  it('lists spells after a slash and makes a real note', async () => {
    await onboard();
    const router = renderAt('/home');
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Home' });
    await user.keyboard('{Control>}k{/Control}');
    const box = await screen.findByRole('combobox', { name: 'Search' });
    await user.type(box, '/');
    expect(await screen.findByRole('option', { name: /\/meeting/ })).toBeInTheDocument();
    await user.type(box, 'no');
    await user.keyboard('{Enter}');
    expect(box).toHaveValue('/note ');
    await user.type(box, 'Ideas for RT-2');
    expect(screen.getByRole('combobox', { name: 'Save to' })).toHaveValue('');
    expect(screen.getByRole('option', { name: /New note: Ideas for RT-2/ })).toBeInTheDocument();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/notes\//));
    expect((await db.notes.toArray()).map((n) => n.title)).toEqual(['Ideas for RT-2']);
  });

  it('remembers what you opened under Recent', async () => {
    await onboard();
    const router = renderAt('/home');
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Home' });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('combobox', { name: 'Search' }), 'Work');
    await user.click(await screen.findByRole('option', { name: /^Work/ }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/s\//));
    await user.keyboard('{Control>}k{/Control}');
    const list = await screen.findByRole('listbox', { name: 'Results' });
    expect(within(list).getByText('Recent')).toBeInTheDocument();
    expect(within(list).getAllByRole('option')[0]).toHaveTextContent('Work');
  });
});
