import { expect } from 'vitest';
import { fn, list, n, near, sameSet, str, type Verifier } from './helpers';

const points: [number, number][] = [[2, 3], [-3, 5], [7, -2], [11, 13], [0, 0], [-4, -9], [0.5, 2.5]];
const same = (f: (x: number, y: number) => number, g: (x: number, y: number) => number) => {
  for (const [x, y] of points) near(f(x, y), g(x, y));
};
const S = Math.sqrt;

export default {
  tasuki: (p, ans) => same(fn(ans[0]), (x) => p.params.a! * x * x + p.params.b! * x + p.params.c!),
  inequality: (p, ans) => {
    const { a, b, c } = p.params;
    const bound = n(ans[1]);
    const greater = str(ans[0]) === 'x > □';
    for (const step of [-7, -1, -0.01, 0.01, 1, 7]) {
      const x = bound + step;
      expect(a! * x + b! > c!).toBe(greater ? x > bound : x < bound);
    }
  },
  absolute: (p, ans) => {
    const found = [];
    for (let x = -50; x <= 50; x += 1) if (Math.abs(x - p.params.a!) === p.params.b) found.push(x);
    sameSet(list(ans[0]), found);
  },
  symmetric: (p, ans) => {
    const { p: a, q: b, cube } = p.params;
    const k = cube ? 3 : 2;
    near(n(ans[0]), (S(a!) + S(b!)) ** k + (S(a!) - S(b!)) ** k);
  },
  integers: (p, ans) => {
    const { k, center, m } = p.params;
    // 開区間の端から個数を求める
    const lo = Math.floor((center! - m!) / k!) + 1;
    const hi = Math.ceil((center! + m!) / k!) - 1;
    expect(n(ans[0])).toBe(hi - lo + 1);
  },
  'double-root': (p, ans) => {
    const { s, prod, minus } = p.params;
    const value = new Function('r', `return ${str(ans[0]).replace(/−/g, '-').replace(/√(\d+)/g, 'r($1)')};`)(S) as number;
    expect(value).toBeGreaterThan(0);
    near(value, S(s! + (minus ? -2 : 2) * S(prod!)));
  },
  'two-variables': (p, ans) => {
    const { xl, yl, c } = p.params;
    same(fn(ans[0]), (x, y) => x * x + 3 * x * y + 2 * y * y + xl! * x + yl! * y + c!);
  },
  'b-square': (_p, ans) => same(fn(ans[0]), (x, y) => (x + y + 2) ** 2),
  'b-reciprocal': (_p, ans) => {
    for (const x of [2 + S(3), 2 - S(3)]) {
      near(x + 1 / x, 4);
      near(n(ans[0]), x ** 2 + x ** -2);
      near(n(ans[1]), x ** 3 + x ** -3);
    }
  },
  'b-system': (_p, ans) => {
    const lo = n(ans[0]);
    const hi = n(ans[1]);
    const ok = (x: number) => 2 * x - 3 < 5 && 3 * x + 4 >= -2;
    for (let i = -1000; i <= 1000; i += 1) {
      const x = i / 100;
      expect(ok(x)).toBe(x >= lo && x < hi);
    }
  },
  'b-part': (_p, ans) => {
    const v = 2 / (S(3) - 1);
    near(n(ans[0]), Math.floor(v));
    near(n(ans[1]), v - Math.floor(v));
  },
} satisfies Record<string, Verifier>;
