import { expect } from 'vitest';
import { fn, n, near, type Verifier } from './helpers';

const points: [number, number][] = [[2, 3], [-3, 5], [7, -2], [11, 13], [0, 0], [-4, -9], [0.5, 2.5]];
const same = (f: (x: number, y: number) => number, g: (x: number, y: number) => number) => {
  for (const [x, y] of points) near(f(x, y), g(x, y));
};

export default {
  expand: (p, ans) => same(fn(ans[0]), (x) => (x + p.params.a!) * (x + p.params.b!)),
  factor: (p, ans) => same(fn(ans[0]), (x) => x * x + p.params.b! * x + p.params.c!),
  common: (p, ans) => same(fn(ans[0]), (x) => p.params.a! * x * x + p.params.b! * x + p.params.c!),
  symmetric: (p, ans) => {
    const { s, pr, diff } = p.params;
    // x, y を t²−st+pr=0 の解（複素数でもよい）として直接計算する
    const d = s! * s! - 4 * pr!;
    const half = s! / 2;
    const sumOfSquares = 2 * (half * half + d / 4);
    near(n(ans[0]), diff ? d : sumOfSquares);
  },
  substitute: (p, ans) => same(fn(ans[0]), (x, y) => (x + y + p.params.k!) * (x - y + p.params.k!)),
  group: (p, ans) => {
    const { a, b } = p.params;
    same(fn(ans[0]), (x, y) => x * y + a! * x + b! * y + a! * b!);
  },
  'square-diff': (p, ans) => {
    const { a, c } = p.params;
    same(fn(ans[0]), (x, y) => x * x + 2 * a! * x + a! * a! - c! * c! * y * y);
  },
  'b-mixed': (_p, ans) => same(fn(ans[0]), (x) => (x + 4) ** 2 - (x + 2) * (x - 2)),
  'b-number': (_p, ans) => expect(n(ans[0])).toBe(103 * 103 - 97 * 97),
  'b-value': (_p, ans) => expect(n(ans[0])).toBe(58 * 58 + 2 * 58 * 42 + 42 * 42),
  'b-shift': (_p, ans) => same(fn(ans[0]), (x) => (x + 3) ** 2 - 5 * (x + 3) - 14),
  'b-fourth': (_p, ans) => {
    const a = n(ans[0]);
    expect(a).toBeGreaterThan(0);
    for (const x of [-3, -1, 0.5, 2, 7]) near((x * x + a * x + 1) * (x * x - a * x + 1), x ** 4 - 7 * x * x + 1);
  },
} satisfies Record<string, Verifier>;
