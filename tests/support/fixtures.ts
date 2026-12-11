import { test as base } from '@playwright/test';
import { BooksPage } from '../pages/BooksPage';
import { LoginPage } from '../pages/LoginPage';

// Page objects as fixtures: every test gets fresh ones, and none shares state with another.
export const test = base.extend<{ booksPage: BooksPage; loginPage: LoginPage }>({
  booksPage: async ({ page }, use) => use(new BooksPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
});

export { expect } from '@playwright/test';
