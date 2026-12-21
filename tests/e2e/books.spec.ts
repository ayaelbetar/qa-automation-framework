import { test, expect } from '../support/fixtures';

const BOOKS_ERROR = 'Books could not be loaded. Please try again later.';

test.describe('Finding books', () => {
  test.beforeEach(async ({ booksPage }) => {
    await booksPage.open();
  });

  test('lists every book with a count', async ({ booksPage }) => {
    await expect(booksPage.cards).toHaveCount(6);
    await expect(booksPage.resultCount).toHaveText('6 books');
  });

  test('search matches part of a title, ignoring case', async ({ booksPage }) => {
    await booksPage.search.fill('LIGHT');
    expect(await booksPage.titles()).toEqual(['The Lighthouse Keeper']);
    await expect(booksPage.resultCount).toHaveText('1 book');
  });

  test('age filter and search work together', async ({ booksPage }) => {
    await booksPage.age.selectOption('9-12');
    await expect(booksPage.cards).toHaveCount(2);
    await booksPage.search.fill('clock');
    expect(await booksPage.titles()).toEqual(['The Clockmaker’s Apprentice']);
  });

  test('a search with no match says so', async ({ booksPage }) => {
    await booksPage.search.fill('dragon');
    await expect(booksPage.cards).toHaveCount(0);
    await expect(booksPage.resultCount).toHaveText('0 books');
  });
});

test.describe('Reading list', () => {
  test('starts empty', async ({ booksPage }) => {
    await booksPage.open();
    await expect(booksPage.listEmpty).toBeVisible();
    await expect(booksPage.listCount).toHaveText('0');
  });

  test('adds and removes a book, and the button says which', async ({ booksPage }) => {
    await booksPage.open();
    const button = booksPage.card('The Moon Fox').getByRole('button');

    await booksPage.addToList('The Moon Fox');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(booksPage.readingList).toHaveText(['The Moon Fox']);

    await booksPage.addToList('The Moon Fox');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(booksPage.readingList).toHaveCount(0);
  });

  test('survives a reload', async ({ booksPage, page }) => {
    await booksPage.open();
    await booksPage.addToList('Rain on the Roof');
    await booksPage.addToList('The Lighthouse Keeper');
    await page.reload();
    await expect(booksPage.readingList).toHaveText(['Rain on the Roof', 'The Lighthouse Keeper']);
    await expect(booksPage.listCount).toHaveText('2');
  });

  test('a broken saved list does not break the page', async ({ booksPage, page }) => {
    await page.addInitScript(() => localStorage.setItem('story-shelf:reading-list', '{not json'));
    await booksPage.open();
    await expect(booksPage.listEmpty).toBeVisible();
  });
});

test('shows an empty list when the books API returns no books', async ({ booksPage, page }) => {
  await page.route('**/api/books', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/');
  await expect(booksPage.resultCount).toHaveText('0 books');
});

test.describe('When the books API is down', () => {
  test('a server error shows a message instead of endless placeholders', async ({ booksPage, page }) => {
    await page.route('**/api/books', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    await page.goto('/');
    await expect(booksPage.resultCount).toHaveText(BOOKS_ERROR);
    await expect(booksPage.placeholders).toHaveCount(0);
  });

  test('a lost connection shows the same message', async ({ booksPage, page }) => {
    await page.route('**/api/books', route => route.abort());
    await page.goto('/');
    await expect(booksPage.resultCount).toHaveText(BOOKS_ERROR);
    await expect(booksPage.placeholders).toHaveCount(0);
  });
});
