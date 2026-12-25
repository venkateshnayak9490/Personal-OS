import { expect, type Page } from '@playwright/test';

/** First run as a researcher, then add a research area and a course from the setup checklist. */
export async function onboard(page: Page, name = 'Venkatesh', { closeTour = true } = {}) {
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByLabel(/What should we call you/).fill(name);
  await page.getByRole('button', { name: /Researcher/ }).click();
  await page.getByRole('button', { name: 'Get started' }).click();
  if (!closeTour) return;
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(name) })).toBeVisible();

  const setup = page.getByRole('region', { name: 'Finish setting up' });
  await setup.getByLabel(/e\.g\. Physical AI/).fill('Physical AI');
  await setup.getByRole('button', { name: 'Add', exact: true }).click();
  await setup.getByLabel('e.g. SMAI').fill('SMAI');
  await setup.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(setup.getByText(/^2 of/)).toBeVisible();
}

/** A section on the Home map: its name, then its open-task count if any ("Work 3 open", "Thesis 2"). */
export const sectionLink = (title: string) =>
  new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s+\\d+( open)?)?$`);

/** Open a section page by its title (desktop sidebar; on phones, the map on Home). */
export async function openSection(page: Page, title: string, isMobile: boolean) {
  if (isMobile) {
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Home' })
      .click();
    await page
      .getByRole('region', { name: 'Your sections' })
      .getByRole('link', { name: sectionLink(title) })
      .click();
  } else {
    const sidebar = page.getByRole('complementary', { name: 'Main navigation' });
    const link = sidebar.getByRole('link', { name: title, exact: true });
    if (!(await link.isVisible())) {
      // Expand parents until the link shows up.
      // Each click turns that button into "Collapse …", so always take the first one left.
      const expand = sidebar.getByRole('button', { name: /^Expand / }).first();
      while (!(await link.isVisible()) && (await expand.count())) await expand.click();
    }
    await link.click();
  }
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

/** Open a built screen in-app (no reload): sidebar on desktop, More tab on phones. */
export async function openScreen(page: Page, name: string, isMobile: boolean) {
  if (isMobile) {
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'More' })
      .click();
    await page.getByRole('main').getByRole('link', { name, exact: true }).click();
  } else {
    const sidebar = page.getByRole('complementary', { name: 'Main navigation' });
    const link = sidebar.getByRole('link', { name, exact: true });
    // Reviews, Analytics and Vault sit in a folded group: open it first.
    if (!(await link.isVisible())) await sidebar.getByRole('button', { name: 'Review and private' }).click();
    await link.click();
  }
}

/** Section page ⚙ → "Add a list here" → pick a template. */
export async function addList(page: Page, template: RegExp) {
  await page.getByRole('button', { name: 'Section options' }).click();
  await page.getByRole('menuitem', { name: 'Add a list here' }).click();
  await page.getByRole('dialog', { name: 'New list' }).getByRole('button', { name: template }).click();
}

/** Add a task on a section page: its tasks are an outline (type a line, press Enter). */
export async function addSectionTask(page: Page, text: string) {
  const main = page.getByRole('main');
  const lines = main.locator('input[aria-label^="Task "]');
  const before = await lines.count();
  await main.getByLabel('New line').last().fill(text);
  await page.keyboard.press('Enter');
  await expect(lines).toHaveCount(before + 1);
}

export const VAULT_PASS = 'lamp river cactus spoon';

/** Set up the Vault through the UI; returns the recovery key shown. */
export async function setupVault(page: Page) {
  await page.goto('/vault');
  const main = page.getByRole('main');
  await main.getByLabel('Passphrase', { exact: true }).fill(VAULT_PASS);
  await main.getByLabel('Type it again').fill(VAULT_PASS);
  await main.getByRole('button', { name: 'Create Vault' }).click();
  const recovery = (await main
    .getByLabel('Recovery key', { exact: true })
    .textContent({ timeout: 15_000 }))!.trim();
  await main.getByLabel('I’ve saved my recovery key').check();
  await main.getByRole('button', { name: 'Open the Vault' }).click();
  await expect(main.getByRole('button', { name: 'New item' })).toBeVisible();
  return recovery;
}
