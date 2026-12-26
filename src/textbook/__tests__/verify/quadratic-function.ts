import { expect } from 'vitest';
import { area, extent, list, n, near, roots, sameSet, type Verifier } from './helpers';

/** 直線と y=a x² の交点を数値で求めて、△OAB を座標から測る */
const triangle = (a: number, m: number, k: number) => {
  const xs = roots((x) => a * x * x - m * x - k);
  expect(xs).toHaveLength(2);
  return area([[0, 0], ...xs.map((x) => [x, m * x + k] as [number, number])]);
};

const equalAreaXs = (a: number, m: number, k: number, target: number) => {
  const [x1, x2] = roots((x) => a * x * x - m * x - k) as [number, number];
  const s = (t: number) => area([[t, a * t * t], [x1, a * x1 * x1], [x2, a * x2 * x2]]);
  return roots((t) => s(t) - target).filter((t) => Math.abs(t) > 1e-6);
};

export default {
  range: (p, ans) => {
    const { n: a, d, p: lo, q: hi } = p.params;
    expect(lo!).toBeLessThan(hi!);
    const [min, max] = extent((x) => (a! / d!) * x * x, lo!, hi!);
    near(n(ans[0]), min);
    near(n(ans[1]), max);
  },
  roc: (p, ans) => {
    const { n: a, d, p: x1, q: x2 } = p.params;
    expect(x2!).toBeGreaterThan(x1!);
    const f = (x: number) => (a! / d!) * x * x;
    near(n(ans[0]), (f(x2!) - f(x1!)) / (x2! - x1!));
  },
  intersect: (p, ans) => {
    const xs = roots((x) => x * x - p.params.m! * x - p.params.k!);
    expect(xs).toHaveLength(2);
    sameSet(list(ans[0]), xs);
  },
  'range-reverse': (p, ans) => {
    const { p: lo, q: hi, edge } = p.params;
    const [min, max] = extent((x) => n(ans[0]) * x * x, lo!, hi!);
    near(min, Math.min(0, edge!));
    near(max, Math.max(0, edge!));
  },
  area: (p, ans) => {
    const { n: a, d, r, s } = p.params;
    const k = a! / d!;
    near(n(ans[0]), triangle(k, k * (r! + s!), -k * r! * s!));
  },
  'equal-area': (p, ans) => {
    const { m, k } = p.params;
    sameSet(list(ans[0]), equalAreaXs(1, m!, k!, triangle(1, m!, k!)));
  },
  'b-range': (_p, ans) => {
    const [min, max] = extent((x) => (-x * x) / 3, -6, 3);
    near(n(ans[0]), min);
    near(n(ans[1]), max);
  },
  'b-area': (_p, ans) => near(n(ans[0]), triangle(0.5, 0.5, 3)),
  'b-moving': (_p, ans) => {
    const target = triangle(0.5, 1, 4) * 0.75;
    sameSet(list(ans[0]), equalAreaXs(0.5, 1, 4, target).filter((t) => t > -2 && t < 4));
  },
  'b-linear-match': (_p, ans) => {
    const a = n(ans[0]);
    const b = n(ans[1]);
    expect(a).toBeLessThan(0);
    const q = extent((x) => (x * x) / 3, -3, 6);
    const l = extent((x) => a * x + b, -3, 6);
    near(l[0], q[0]);
    near(l[1], q[1]);
  },
} satisfies Record<string, Verifier>;
