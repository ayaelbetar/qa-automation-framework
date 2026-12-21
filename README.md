# qa-automation-framework

A Playwright + TypeScript test framework with three kinds of checks:

- **End-to-end** tests of real user journeys.
- **Accessibility** tests with axe (WCAG 2.1 AA) plus keyboard checks.
- A **performance budget** that fails the build when the page gets slower or heavier.

It tests **Story Shelf**, a small children's-book app that lives in [`demo-app/`](demo-app). It has a book list with search and an age filter, a reading list saved in the browser, and a sign-in form. The app ships with the repo, so anyone can clone it and run every test with no accounts or external services.

![Playwright HTML report: 49 tests passed across desktop and mobile, 0 flaky](docs/report.png)

*The HTML report from a full run. CI uploads it as an artifact on every run, with a trace and a screenshot for any failure.*

## Run it

```bash
npm ci
npx playwright install chromium
npx playwright test          # all tests: desktop and mobile
npm run report               # open the HTML report
```

Single groups: `npm run test:e2e`, `npm run test:a11y`, `npm run test:perf`.

## Structure

```
demo-app/              the app under test (plain HTML/JS + a tiny Node server)
tests/
  e2e/                 user journeys: finding books, the reading list, sign-in
  a11y/                axe scans (WCAG 2.1 AA) and keyboard-only journeys
  perf/                performance budget (budget.json) and the test that enforces it
  pages/               page objects
  support/             fixtures and collision-free test data
.github/workflows/     CI: typecheck, all tests, a stability check on PRs, the report as an artifact
```

## What is tested

| Area | Examples |
|---|---|
| Search and filters | Partial, case-insensitive search; age filter combined with search; an empty result says so |
| Reading list | Add and remove; the button's pressed state; survives a reload; a corrupted saved list doesn't break the page |
| Sign-in | Valid sign-in; the same message for a wrong password and an unknown email; 5 invalid email formats; minimum password length; nothing is sent to the server while the form is invalid |
| Resilience | An empty API answer, a server error and a lost connection, using `page.route` to fake the server; a failure shows a message instead of endless placeholders |
| Accessibility | No serious or critical axe violations on each page and state (including error states); skip link; keyboard-only add; buttons whose name says which book |
| Performance | FCP, LCP, CLS and Total Blocking Time with a 4× slower CPU; script and style bytes; request count |

Every test runs on **desktop Chrome** and a **Pixel 7** viewport. The performance budget runs on desktop only, because it uses Chrome DevTools throttling.

## Accessibility approach

- **axe** scans each page in more than one state (empty, filtered, with errors shown), since violations often appear only after an interaction.
- **Serious and critical** violations fail the test. Minor and moderate ones are attached to the report, so they are seen without blocking a merge.
- **axe can't judge everything.** It can't tell whether a keyboard user can actually complete a task, so the keyboard journeys are tested by hand-written steps.

## The performance budget

[`tests/perf/budget.json`](tests/perf/budget.json) holds the limits. The test measures the books page with the CPU slowed 4×, roughly a mid-range phone, and fails with the list of metrics that went over.

**It caught a real problem on its first run.** The page measured a **Cumulative Layout Shift of 0.279**, almost three times the 0.1 limit. The books are loaded from an API, so the page first rendered an empty list, then jumped when the cards arrived. Placeholder cards of the same size now hold the space until the data arrives. **CLS dropped to 0**, and the test guards it from now on.

Raising a number in `budget.json` is allowed, but the pull request has to explain why.

## Flaky tests

This suite runs with **no retries**. A test that needs a retry to pass has a bug, and a retry only hides it. CI also runs every test 3 times on each pull request, and any test that passes only sometimes fails the build.

The rules below come from real flaky tests I have seen on a production project. Each one is built into this framework:

| Real flaky test | Cause | Rule here |
|---|---|---|
| A timestamp check failed now and then | The value before was read from memory (nanoseconds), the value after from PostgreSQL (microseconds) | Compare values from the same source |
| Login tests failed depending on test order | Code was loaded lazily, so the first login could run before the auth library was ready | Tests share no state, and each one creates its own (fixtures) |
| Random names collided | 35 random names with a uniqueness rule: collisions are likelier than they look (the birthday paradox) | Test data comes from a sequence, not random generators ([`testData.ts`](tests/support/testData.ts)) |
| A name with an apostrophe broke a check | *O'Hara* is HTML-escaped on the page | Assert on what the user sees, with role and label locators |
| CI was red while every test passed | The runner saw the host's 36 CPU cores, not the container's 2, started too many workers, and was killed for memory | Workers pinned to 2 in CI |

Also:
- **No fixed sleeps.** Tests wait for a state (`expect(...).toBeVisible()`, `waitForLoadState`), never for a number of milliseconds.
- **Locators** use role, label and test ID, not CSS paths that change with styling.

## CI

[`.github/workflows/tests.yml`](.github/workflows/tests.yml) runs on every push to `main` and every pull request:

1. Typecheck.
2. All tests on desktop and mobile.
3. Pull requests only: every test 3 times, to catch flakiness.
4. The HTML report uploaded as an artifact, with traces and screenshots of any failure.

## License

MIT
