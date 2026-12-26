import { expect } from 'vitest';
import { list, n, near, type Verifier } from './helpers';

const isLowest = (r: number[]) => {
  for (let d = 2; d <= Math.min(...r); d += 1) expect(r.every((x) => x % d === 0)).toBe(false);
};
const sameRatio = (r: number[], values: number[]) => {
  expect(r).toHaveLength(values.length);
  r.forEach((x, i) => near(x * values[0]!, values[i]! * r[0]!));
  isLowest(r);
};

export default {
  simplify: (p, ans) => sameRatio(list(ans[0]), [p.params.x!, p.params.y!]),
  missing: (p, ans) => near(p.params.a! / p.params.b!, p.params.c! / n(ans[0])),
  share: (p, ans) => {
    const { total, a, b } = p.params;
    const younger = n(ans[0]);
    expect(Number.isInteger(younger)).toBe(true);
    near((total! - younger) / younger, b! / a!);
    expect(younger).toBeLessThan(total! - younger);
  },
  percent: (p, ans) => {
    const { base, pct, part, mode } = p.params;
    expect(Number.isInteger(part)).toBe(true);
    const x = n(ans[0]);
    const triple = mode === 0 ? [base!, pct!, x] : mode === 1 ? [base!, x, part!] : [x, pct!, part!];
    near(triple[0]! * triple[1]!, triple[2]! * 100);
  },
  chain: (p, ans) => {
    const { a, b, c, d } = p.params;
    sameRatio(list(ans[0]), [a! * c!, b! * c!, b! * d!]);
  },
  discount: (p, ans) => {
    const { up, off, gain } = p.params;
    const cost = n(ans[0]);
    near(cost * (1 + up! / 100) * (1 - off! / 100) - cost, gain!);
    expect(gain!).toBeGreaterThan(0);
  },
  salt: (p, ans) => {
    const { low, high, mid, total } = p.params;
    const x = n(ans[0]);
    const y = n(ans[1]);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    near(x + y, total!);
    near((x * low! + y * high!) / (x + y), mid!);
  },
  'b-fraction-ratio': (_p, ans) => sameRatio(list(ans[0]), [2 / 3 * 15, 4 / 5 * 15]),
  'b-up-down': (_p, ans) => near(n(ans[0]), 2000 * 1.2 * 0.8),
  'b-give': (_p, ans) => {
    const sister = n(ans[0]);
    const younger = (sister * 3) / 5;
    near(sister - 400, younger + 400);
  },
  'b-students': (_p, ans) => {
    const boys = n(ans[0]);
    near(boys * 1.2 + (35 - boys) * 0.8, 36);
  },
  'b-salt-draw': (_p, ans) => {
    const x = n(ans[0]);
    expect(x).toBeGreaterThan(0);
    expect(2 * x).toBeLessThan(100);
    let salt = 10;
    for (const out of [x, 2 * x]) salt -= (salt * out) / 100;
    near(salt, 24 / 5);
  },
} satisfies Record<string, Verifier>;
