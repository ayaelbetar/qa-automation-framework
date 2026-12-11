import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../support/fixtures';

const budget = JSON.parse(readFileSync(join(__dirname, 'budget.json'), 'utf8')) as Record<string, number>;

interface Metrics {
  firstContentfulPaintMs: number;
  largestContentfulPaintMs: number;
  cumulativeLayoutShift: number;
  totalBlockingTimeMs: number;
  scriptBytes: number;
  styleBytes: number;
  requests: number;
}

test.describe('Performance budget', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'CDP throttling and LCP are Chromium-only');

  test('books page stays within budget', async ({ page, booksPage }, testInfo) => {
    // A mid-range phone's CPU, roughly: the budget has to hold where users are, not on a fast laptop.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    await page.addInitScript(() => {
      const w = window as unknown as { __perf: { lcp: number; cls: number; tbt: number } };
      w.__perf = { lcp: 0, cls: 0, tbt: 0 };
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) w.__perf.lcp = e.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!e.hadRecentInput) w.__perf.cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) w.__perf.tbt += Math.max(0, e.duration - 50);
      }).observe({ type: 'longtask', buffered: true });
    });

    await booksPage.open();
    // Let late paints and shifts land before reading them: no network left, then two frames.
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

    const metrics: Metrics = await page.evaluate(() => {
      const w = window as unknown as { __perf: { lcp: number; cls: number; tbt: number } };
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const bytes = (type: string) =>
        resources.filter(r => r.initiatorType === type).reduce((sum, r) => sum + (r.encodedBodySize || 0), 0);
      return {
        firstContentfulPaintMs: Math.round(fcp),
        largestContentfulPaintMs: Math.round(w.__perf.lcp),
        cumulativeLayoutShift: Number(w.__perf.cls.toFixed(3)),
        totalBlockingTimeMs: Math.round(w.__perf.tbt),
        scriptBytes: bytes('script'),
        styleBytes: bytes('link'),
        requests: resources.length + 1,
      };
    });

    await testInfo.attach('performance.json', { body: JSON.stringify({ metrics, budget }, null, 2), contentType: 'application/json' });

    const over = (Object.keys(metrics) as (keyof Metrics)[])
      .filter(key => metrics[key] > budget[key])
      .map(key => `${key}: ${metrics[key]} > ${budget[key]}`);
    expect(over, `over budget:\n${over.join('\n')}`).toEqual([]);
    expect(metrics.largestContentfulPaintMs, 'LCP was not measured').toBeGreaterThan(0);
  });
});
