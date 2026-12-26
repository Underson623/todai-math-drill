import { expect } from 'vitest';
import { n, near, type Verifier } from './helpers';

const S = Math.sqrt;
const frac01 = (m: number) => S(m) - Math.floor(S(m));

export default {
  simplify: (p, ans) => near(n(ans[0]), S(p.params.m!)),
  mix: (p, ans) => {
    const { r, m, t, u } = p.params;
    near(n(ans[0]), S(m!) - t! / S(r!) + S(u!));
  },
  product: (p, ans) => {
    const { r, a, b } = p.params;
    near(n(ans[0]), (S(r!) + a!) * (S(r!) + b!));
  },
  'shift-square': (p, ans) => {
    const { m, k, e } = p.params;
    const b = frac01(m!);
    expect(b).toBeGreaterThan(0);
    near(n(ans[0]), b * b + k! * b + e!);
  },
  natural: (p, ans) => {
    let k = 1;
    while (!Number.isInteger(S(p.params.m! * k))) k += 1;
    expect(n(ans[0])).toBe(k);
  },
  conjugate: (p, ans) => {
    const { p: a, q: b, diff } = p.params;
    const x = S(a!) + S(b!);
    const y = S(a!) - S(b!);
    near(n(ans[0]), diff ? x * x - y * y : x * x + x * y + y * y);
  },
  'b-rationalize': (_p, ans) => near(n(ans[0]), 6 / S(12)),
  'b-part': (_p, ans) => near(n(ans[0]), 9 + frac01(10) * (frac01(10) + 6)),
  'b-count': (_p, ans) => {
    let c = 0;
    for (let k = 1; k < 100; k += 1) if (S(3 * k) > 4 && S(3 * k) < 6) c += 1;
    expect(n(ans[0])).toBe(c);
  },
  'b-reciprocal': (_p, ans) => {
    const x = S(5) - 2;
    near(n(ans[0]), x * x + 4 * x + 7);
  },
  'b-halves': (_p, ans) => near(n(ans[0]), 3 / S(2) - S(2)),
  'b-part-value': (_p, ans) => {
    const v = 2 / (3 - S(7));
    const a = Math.floor(v);
    const b = v - a;
    near(n(ans[0]), a * a + b * b + 4 * b - 3 / b);
  },
} satisfies Record<string, Verifier>;
