import { expect } from 'vitest';
import { list, n, near, roots, sameSet, type Verifier } from './helpers';

const solve = (a: number, b: number, c: number) => {
  const xs = roots((x) => a * x * x + b * x + c);
  expect(xs).toHaveLength(2);
  return xs;
};

export default {
  factor: (p, ans) => sameSet(list(ans[0]), solve(1, p.params.b!, p.params.c!)),
  'square-form': (p, ans) => {
    const { a, m, rhs } = p.params;
    const xs = list(ans[0]);
    expect(xs).toHaveLength(2);
    expect(Math.abs(xs[0]! - xs[1]!)).toBeGreaterThan(0.1);
    for (const x of xs) near(m! * (x - a!) ** 2, rhs!);
  },
  formula: (p, ans) => sameSet(list(ans[0]), solve(p.params.a!, p.params.b!, p.params.c!)),
  coefficients: (p, ans) => {
    for (const x of [p.params.r!, p.params.s!]) near(x * x + n(ans[0]) * x + n(ans[1]), 0);
    expect(p.params.r).not.toBe(p.params.s);
  },
  rectangle: (p, ans) => {
    const { d, s } = p.params;
    const found: number[] = [];
    for (let x = 1; x <= 200; x += 1) if (x * (x + d!) === s) found.push(x);
    sameSet([n(ans[0])], found);
  },
  path: (p, ans) => {
    const { h, w, rest } = p.params;
    const x = n(ans[0]);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(Math.min(h!, w!));
    // 面積の引き算で別に確認し、範囲内の解が1つだけであることも見る
    near(h! * w! - (w! * x + h! * x - x * x), rest!);
    expect(roots((t) => (h! - t) * (w! - t) - rest!, 0.001, Math.min(h!, w!) - 0.001)).toHaveLength(1);
  },
  'b-zero-root': (_p, ans) => sameSet(list(ans[0]), solve(4, -12, 0)),
  'b-completing': (_p, ans) => sameSet(list(ans[0]), solve(1, -8, 10)),
  'b-other-root': (_p, ans) => sameSet([2, n(ans[1])], solve(1, n(ans[0]), -12)),
  'b-consecutive': (_p, ans) => {
    const found = [];
    for (let k = 1; k < 50; k += 1) if (k * k + (k + 1) ** 2 === 145) found.push(k);
    sameSet([n(ans[0])], found);
  },
  'b-integer-root': (_p, ans) => {
    let count = 0;
    for (let a = 1; a <= 6; a += 1) {
      for (let b = 1; b <= 6; b += 1) {
        let found = 0;
        for (let x = -50; x <= 50; x += 1) if (x * x - a * x + b === 0) found += 1;
        const double = a * a === 4 * b && found === 1;
        if (found === 2 || double) count += 1;
      }
    }
    expect(n(ans[0])).toBe(count);
  },
  'b-count': (_p, ans) => {
    const k = n(ans[0]);
    const x = n(ans[1]);
    near(36 - 4 * k, 0);
    near(x * x - 6 * x + k, 0);
  },
} satisfies Record<string, Verifier>;
