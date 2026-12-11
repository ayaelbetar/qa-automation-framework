// Test data that can't collide.
//
// Random fake names look unique but aren't: with 35 records the chance of two equal names is far higher than
// intuition says (the birthday paradox), and a name like "O'Hara" changes once it is HTML-escaped. Both have made
// real suites flaky. Data here is built from a per-worker sequence instead, so every value is unique, readable and
// the same on every run.
let next = 0;

export function uniqueEmail(prefix = 'reader'): string {
  next += 1;
  return `${prefix}.${process.pid}.${next}@example.com`;
}

export const DEMO_USER = { email: 'reader@example.com', password: 'correct-horse', name: 'Sam' } as const;
