import { test, expect } from '../support/fixtures';
import { DEMO_USER, uniqueEmail } from '../support/testData';

test.describe('Sign in', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('welcomes a known reader', async ({ loginPage }) => {
    await loginPage.signIn(DEMO_USER.email, DEMO_USER.password);
    await expect(loginPage.welcome).toHaveText(`Welcome back, ${DEMO_USER.name}!`);
  });

  test('refuses a wrong password without saying which field was wrong', async ({ loginPage }) => {
    await loginPage.signIn(DEMO_USER.email, 'wrong-password');
    await expect(loginPage.error('password')).toHaveText('Email or password is incorrect.');
    await expect(loginPage.welcome).toBeEmpty();
  });

  test('refuses an unknown email the same way', async ({ loginPage }) => {
    await loginPage.signIn(uniqueEmail(), 'any-password');
    await expect(loginPage.error('password')).toHaveText('Email or password is incorrect.');
  });

  for (const email of ['', 'reader', 'reader@', 'reader@example', 'two words@example.com']) {
    test(`flags an invalid email: "${email}"`, async ({ loginPage }) => {
      await loginPage.signIn(email, 'long-enough');
      await expect(loginPage.error('email')).toHaveText('Enter a valid email address.');
      await expect(loginPage.email).toHaveAttribute('aria-invalid', 'true');
      await expect(loginPage.email).toBeFocused();
    });
  }

  test('needs a password of at least 8 characters', async ({ loginPage }) => {
    await loginPage.signIn(DEMO_USER.email, '1234567');
    await expect(loginPage.error('password')).toHaveText('Password must be at least 8 characters.');
  });

  test('sends nothing to the server while the form is invalid', async ({ loginPage, page }) => {
    let calls = 0;
    await page.route('**/api/login', route => {
      calls += 1;
      return route.continue();
    });
    await loginPage.signIn('not-an-email', 'short');
    await expect(loginPage.error('email')).toBeVisible();
    expect(calls).toBe(0);
  });
});
