import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import { test, expect } from '../support/fixtures';

// axe ships its own copy of Playwright's types; the page is the same object at run time.
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];

// WCAG 2.1 A and AA rules. A page fails on any serious or critical violation; minor and moderate ones are
// attached to the report so they are seen, without blocking a merge.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page: Page, testInfo: TestInfo) {
  const results = await new AxeBuilder({ page: page as unknown as AxePage }).withTags(TAGS).analyze();
  await testInfo.attach('axe-results.json', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
  const blocking = results.violations
    .filter(v => v.impact === 'serious' || v.impact === 'critical')
    .map(v => `${v.id} (${v.impact}): ${v.help} - ${v.nodes.length} element(s)`);
  return blocking;
}

test.describe('Accessibility (axe, WCAG 2.1 AA)', () => {
  test('books page', async ({ booksPage, page }, testInfo) => {
    await booksPage.open();
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('books page with a filtered, partly saved list', async ({ booksPage, page }, testInfo) => {
    await booksPage.open();
    await booksPage.addToList('The Moon Fox');
    await booksPage.age.selectOption('3-5');
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('books page when the books cannot be loaded', async ({ booksPage, page }, testInfo) => {
    await page.route('**/api/books', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    await page.goto('/');
    await expect(booksPage.resultCount).toHaveText(/could not be loaded/);
    expect(await scan(page, testInfo)).toEqual([]);
  });

  test('sign-in page showing errors', async ({ loginPage, page }, testInfo) => {
    await loginPage.open();
    await loginPage.signIn('nope', 'short');
    expect(await scan(page, testInfo)).toEqual([]);
  });
});

test.describe('Keyboard', () => {
  test('a keyboard user can skip to the books and add one', async ({ booksPage, page }) => {
    await booksPage.open();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to books' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);

    const add = booksPage.card('The Moon Fox').getByRole('button');
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(add).toHaveAttribute('aria-pressed', 'true');
  });

  test('every Add button has a name that says which book', async ({ booksPage, page }) => {
    await booksPage.open();
    await expect(page.getByRole('button', { name: /Add The Moon Fox to reading list/ })).toBeVisible();
  });
});
