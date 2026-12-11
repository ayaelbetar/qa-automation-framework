import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: CI,
  // No retries: a test that needs a retry to pass is a bug to fix, not to hide. See "Flaky tests" in the README.
  retries: 0,
  workers: CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list'], ['junit', { outputFile: 'test-results/junit.xml' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Lets the suite run against an installed Chrome when Playwright's own browser isn't downloaded.
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /perf/ },
  ],
  webServer: {
    command: 'node demo-app/server.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    env: { PORT: String(PORT) },
  },
});
