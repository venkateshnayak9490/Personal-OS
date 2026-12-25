import { expect, test } from '@playwright/test';
import { onboard, openScreen, openSection } from './helpers';

test('Inbox: Move to a new note keeps the words; Undo brings the task back', async ({ page }) => {
  await onboard(page);
  await page.goto('/inbox');
  const main = page.getByRole('main');
  await main.getByLabel('New task title').fill('Thoughts on RT-2');
  await page.keyboard.press('Enter');
  await main.getByLabel('Move Thoughts on RT-2 to a section').selectOption({ label: 'A new note' });
  await expect(page.getByText('Turned into a note')).toBeVisible();
  // The task row is gone (the new note is listed under "Notes not in a section" until you file it).
  const moveTask = main.getByLabel('Move Thoughts on RT-2 to a section');
  await expect(moveTask).toBeHidden();
  await expect(main.getByRole('link', { name: 'Thoughts on RT-2' })).toBeVisible();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(moveTask).toBeVisible();

  await moveTask.selectOption({ label: 'A new note' });
  await page.goto('/notes');
  await expect(page.getByRole('main').getByText('Thoughts on RT-2').first()).toBeVisible();
});

test('goals count themselves: a Papers goal follows the list status', async ({ page, isMobile }) => {
  await onboard(page);
  // A paper on the Research page's Papers list, marked Read.
  await openSection(page, 'Research', isMobile);
  const main = page.getByRole('main');
  await main.getByLabel('New paper').fill('RT-2');
  await page.keyboard.press('Enter');
  await expect(main.getByText('RT-2').first()).toBeVisible();

  await page.goto('/goals');
  await main.getByRole('button', { name: 'New goal' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'New goal' });
  await sheet.getByLabel('Goal', { exact: true }).fill('Read 30 papers');
  await sheet.getByLabel('What you count').fill('papers');
  await sheet.getByLabel('Target', { exact: true }).fill('30');
  await sheet.getByLabel('Counts').selectOption({ label: 'Items in a list status' });
  await sheet.getByLabel('List', { exact: true }).selectOption({ label: 'Papers' });
  await sheet.getByLabel('Status', { exact: true }).selectOption({ index: 0 });
  await sheet.getByRole('button', { name: 'Create' }).click();
  const goal = main.getByRole('listitem').filter({ hasText: 'Read 30 papers' });
  await expect(goal.getByText('1/30 papers')).toBeVisible();
});

test('People ↔ Occasions: a birthday entered in People shows on the Occasions calendar', async ({
  page,
  isMobile,
}) => {
  await page.clock.install({ time: new Date('2026-11-18T08:00:00+05:30') });
  await onboard(page);
  await page.goto('/people');
  const main = page.getByRole('main');
  await main.getByLabel('New person').fill('Ravi');
  await page.keyboard.press('Enter');
  await main.getByText('Ravi', { exact: true }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Ravi' });
  await sheet.getByLabel('Birthday').fill('1999-11-24');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await openSection(page, 'Dates & Occasions', isMobile);
  const cal = main.getByRole('region', { name: 'Occasions calendar' });
  await expect(cal.getByRole('gridcell', { name: 'Tuesday 24 November 2026, 1 occasion' })).toBeVisible();
  await expect(cal.getByRole('list', { name: 'Upcoming occasions' })).toContainText('Ravi · Birthday');
  await cal.getByRole('gridcell', { name: /Tuesday 24 November 2026/ }).click();
  const row = cal
    .getByRole('list', { name: 'Occasions on this date' })
    .getByRole('listitem', { name: 'Ravi' });
  await expect(row).toContainText('27 years');
  await expect(row.getByRole('link', { name: 'From People' })).toBeVisible();

  // The occasion sheet suggests people for "For / with".
  await cal.getByRole('button', { name: 'Add occasion' }).click();
  await expect(page.locator('datalist#oc-people option[value="Ravi"]')).toHaveCount(1);
});

test('calendar layers: health plan items show, and a layer can be switched off', async ({
  page,
  isMobile,
}) => {
  await page.clock.install({ time: new Date('2026-11-18T07:00:00+05:30') });
  await onboard(page);
  await openSection(page, 'Health', isMobile);
  await page.getByRole('main').getByRole('button', { name: 'Add a reminder' }).click();
  const sheet = page.getByRole('dialog', { name: 'New reminder' });
  await sheet.getByLabel('What').fill('Stretch');
  await sheet.getByLabel('Every').fill('1');
  await sheet.getByLabel('Unit').selectOption('days');
  await sheet.getByLabel('At', { exact: true }).fill('11:00');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();

  await page.goto('/calendar');
  const main = page.getByRole('main');
  await expect(main.getByText('Stretch').first()).toBeVisible();
  const health = main
    .getByRole('group', { name: 'Calendar layers' })
    .getByRole('button', { name: 'Health plan' });
  await health.click();
  await expect(health).toHaveAttribute('aria-pressed', 'false');
  await expect(main.getByText('Stretch')).toHaveCount(0);
  await page.reload();
  await expect(main.getByText('Stretch')).toHaveCount(0); // remembered
});

test('notes live where the work is: a new note from a section belongs to it and is listed there', async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await openSection(page, 'Thesis', isMobile);
  const main = page.getByRole('main');
  await main.getByRole('region', { name: 'Notes' }).getByRole('button', { name: 'New note' }).click();
  await expect(page).toHaveURL(/\/notes\//);
  await main.getByLabel('Note title').fill('Chapter 3 outline');
  await main.getByLabel('Note title').blur();
  await expect(main.getByLabel('Note section')).toHaveValue(/.+/); // it belongs to Thesis

  await openSection(page, 'Thesis', isMobile);
  await main
    .getByRole('region', { name: 'Notes' })
    .getByRole('link', { name: /Chapter 3 outline/ })
    .click();
  await expect(main.getByLabel('Note title')).toHaveValue('Chapter 3 outline');
});

test('coursework: a class timetable per course, and what is due across all courses', async ({
  page,
  isMobile,
}) => {
  await page.clock.install({ time: new Date('2026-11-18T08:00:00+05:30') });
  await onboard(page); // adds the course SMAI
  await openSection(page, 'SMAI', isMobile);
  const main = page.getByRole('main');
  const classes = main.getByRole('region', { name: 'Classes' });
  await classes.getByRole('button', { name: 'Add class time' }).click();
  const sheet = page.getByRole('dialog', { name: 'New event' });
  await expect(sheet.getByLabel('Event', { exact: true })).toHaveValue('SMAI');
  await expect(sheet.getByLabel('Repeat')).toHaveValue('weekly');
  await sheet.getByRole('button', { name: 'Create' }).click();
  await expect(sheet).toBeHidden();
  await expect(classes.getByRole('button', { name: /Every week on Wed, 9:00 AM–10:00 AM/ })).toBeVisible();

  // A task for the course, due tomorrow, from the New task sheet on the course page.
  await page.getByRole('button', { name: 'New task' }).first().click();
  const add = page.getByRole('dialog', { name: 'New task' });
  await add.getByLabel('New task title').fill('Quiz prep tomorrow');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');

  await openSection(page, 'Coursework', isMobile);
  const due = main.getByRole('list', { name: 'Due across courses' });
  await expect(due.getByRole('listitem').filter({ hasText: 'Quiz prep' })).toContainText('Tomorrow');
  await expect(due.getByRole('listitem').filter({ hasText: 'Quiz prep' })).toContainText('SMAI');
});

test('feedback: written from its own page, kept, and marked done', async ({ page, isMobile }) => {
  await onboard(page);
  await openScreen(page, 'Feedback', isMobile);
  const main = page.getByRole('main');
  await main.getByLabel('About').selectOption('Habits');
  await main.getByLabel('What would you change?').fill('Bigger buttons');
  await main.getByRole('button', { name: 'Save feedback' }).click();
  const open = main.getByRole('list', { name: 'To change' });
  await expect(open).toContainText('Bigger buttons'); // saved before the reload
  await page.reload();
  await expect(open.getByRole('listitem').filter({ hasText: 'Habits' })).toContainText('Bigger buttons');
  await open.getByRole('checkbox', { name: 'Done: Bigger buttons' }).click();
  await expect(main.getByRole('list', { name: 'Done' })).toContainText('Bigger buttons');
});
