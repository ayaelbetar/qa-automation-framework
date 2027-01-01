import { expect, type Locator, type Page } from '@playwright/test';

export class BooksPage {
  readonly search: Locator;
  readonly age: Locator;
  readonly resultCount: Locator;
  readonly cards: Locator;
  readonly placeholders: Locator;
  readonly readingList: Locator;
  readonly listCount: Locator;
  readonly listEmpty: Locator;

  constructor(private readonly page: Page) {
    this.search = page.getByLabel('Search by title');
    this.age = page.getByLabel('Age');
    this.resultCount = page.getByRole('status');
    this.cards = page.locator('[data-testid="book-card"]');
    this.placeholders = page.locator('#books .skeleton');
    this.readingList = page.locator('#reading-list li');
    this.listCount = page.locator('#list-count');
    this.listEmpty = page.getByText('No books yet.');
  }

  async open() {
    await this.page.goto('/');
    // The book list comes from an API call: wait for it rather than for a fixed time.
    await expect(this.cards.first()).toBeVisible();
  }

  card(title: string) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) });
  }

  async addToList(title: string) {
    await this.card(title).getByRole('button').click();
  }

  titles() {
    return this.cards.getByRole('heading').allTextContents();
  }
}
