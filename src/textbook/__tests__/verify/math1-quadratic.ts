import { expect } from 'vitest';
import { extent, list, n, near, roots, sameSet, str, type Verifier } from './helpers';

const f = (a: number, b: number, c: number) => (x: number) => a * x * x + b * x + c;
/** 頂点を数値的に探す（三分探索） */
const vertex = (g: (x: number) => number, up: boolean) => {
  let lo = -100;
  let hi = 100;
  for (let i = 0; i < 300; i += 1) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (up ? g(a) < g(b) : g(a) > g(b)) hi = b;
    else lo = a;
  }
  return lo;
};

export default {
  vertex: (p, ans) => {
    const g = f(p.params.a!, p.params.b!, p.params.c!);
    const x = vertex(g, p.params.a! > 0);
    expect(n(ans[0])).toBeCloseTo(x, 5);
    near(n(ans[1]), g(n(ans[0])));
    near(g(n(ans[0]) + 1), g(n(ans[0]) - 1));
  },
  inequality: (p, ans) => {
    const { b, c, less } = p.params;
    const g = f(1, b!, c!);
    const xs = roots(g);
    sameSet(list(ans[0]), xs);
    const [r, s] = [...xs].sort((u, v) => u - v) as [number, number];
    const between = str(ans[1]) === '2数の間';
    for (const x of [r - 3, r - 0.1, r + 0.1, (r + s) / 2, s - 0.1, s + 0.1, s + 3]) {
      const holds = less ? g(x) < 0 : g(x) > 0;
      expect(holds).toBe(between ? x > r && x < s : x < r || x > s);
    }
  },
  'min-max': (p, ans) => {
    const g = f(p.params.a!, p.params.b!, p.params.c!);
    expect(n(ans[0])).toBeCloseTo(g(vertex(g, p.params.a! > 0)), 6);
  },
  interval: (p, ans) => {
    const { a, b, c, lo, hi } = p.params;
    expect(hi!).toBeGreaterThan(lo!);
    const [min, max] = extent(f(a!, b!, c!), lo!, hi!);
    // extent は刻みで調べるので、頂点が刻みの間でも近似で一致する
    expect(n(ans[0])).toBeCloseTo(max, 4);
    expect(n(ans[1])).toBeCloseTo(min, 4);
  },
  determine: (p, ans) => {
    const { x1, y1, y2, x3, y3 } = p.params;
    const g = f(n(ans[0]), n(ans[1]), n(ans[2]));
    expect(n(ans[0])).not.toBe(0);
    near(g(x1!), y1!);
    near(g(0), y2!);
    near(g(x3!), y3!);
  },
  parameter: (p, ans) => {
    const { p: h, lo, hi, min } = p.params;
    const [low, high] = extent(f(1, -2 * h!, n(ans[0])), lo!, hi!);
    expect(low).toBeCloseTo(min!, 4);
    expect(n(ans[1])).toBeCloseTo(high, 4);
  },
  'always-positive': (p, ans) => {
    const { h, shift } = p.params;
    const bound = n(ans[0]);
    const minimum = (k: number) => extent(f(1, -2 * h!, k + shift!), -20, 20)[0];
    expect(minimum(bound + 0.01)).toBeGreaterThan(0);
    expect(minimum(bound)).toBeLessThanOrEqual(1e-4);
  },
  'b-shift': (_p, ans) => {
    for (const x of [-2, 0, 1, 5]) near(x * x + n(ans[0]) * x + n(ans[1]), (x - 3) ** 2 - 2);
  },
  'b-fraction-vertex': (_p, ans) => expect(n(ans[0])).toBeCloseTo(f(1, 3, 1)(vertex(f(1, 3, 1), true)), 8),
  'b-product': (_p, ans) => expect(n(ans[0])).toBeCloseTo(extent((x) => x * (10 - x), 0, 10)[1], 4),
  'b-moving-axis': (_p, ans) => {
    for (const a of [2.5, 3, 7]) {
      near(extent(f(1, -2 * a, 3), 0, 2)[0], n(ans[0]) - n(ans[1]) * a);
    }
  },
} satisfies Record<string, Verifier>;
