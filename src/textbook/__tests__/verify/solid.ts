import { expect } from 'vitest';
import { dist, list, n, near, type Verifier } from './helpers';

/** 四面体の体積（スカラー三重積） */
const tetra = (a: number[], b: number[], c: number[], d: number[]) => {
  const [u, v, w] = [b, c, d].map((p) => p.map((x, i) => x - a[i]!)) as [number[], number[], number[]];
  return Math.abs(
    u[0]! * (v[1]! * w[2]! - v[2]! * w[1]!) -
      u[1]! * (v[0]! * w[2]! - v[2]! * w[0]!) +
      u[2]! * (v[0]! * w[1]! - v[1]! * w[0]!),
  ) / 6;
};
/** 回転体の体積（円板の数値積分）÷π */
const revolve = (radius: (z: number) => number, lo: number, hi: number) => {
  const steps = 20000;
  const h = (hi - lo) / steps;
  let s = 0;
  for (let i = 0; i < steps; i += 1) {
    const z = lo + h * (i + 0.5);
    s += radius(z) ** 2 * h;
  }
  return s;
};

/** 辺を通る経路の長さを、通過点を動かして数値的に最小化する */
const minPath = (from: number[], to: number[], edge: (t: number) => number[], len: number) => {
  let lo = 0;
  let hi = len;
  const f = (t: number) => dist(from, edge(t)) + dist(edge(t), to);
  for (let i = 0; i < 200; i += 1) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (f(a) < f(b)) hi = b;
    else lo = a;
  }
  return f(lo);
};

export default {
  diagonal: (p, ans) => near(n(ans[0]), dist([0, 0, 0], [p.params.a!, p.params.b!, p.params.c!])),
  cone: (p, ans) => {
    const { r, l } = p.params;
    const h = n(ans[0]);
    near(dist([r!, 0], [0, h]), l!);
    expect(n(ans[1])).toBeCloseTo(revolve((z) => r! * (1 - z / h), 0, h), 4);
  },
  pyramid: (p, ans) => {
    const { a, l } = p.params;
    const h = n(ans[0]);
    expect(h).toBeGreaterThan(0);
    const apex = [a! / 2, a! / 2, h];
    near(dist(apex, [0, 0, 0]), l!);
    near(n(ans[1]), tetra([0, 0, 0], [a!, 0, 0], [a!, a!, 0], apex) + tetra([0, 0, 0], [a!, a!, 0], [0, a!, 0], apex));
  },
  frustum: (p, ans) => {
    const { m, n: k, whole } = p.params;
    // 高さ k、体積 whole の円錐を頂点から m の位置で切る
    const R = Math.sqrt((3 * whole!) / k!);
    const top = revolve((z) => (R * z) / k!, 0, m!);
    expect(n(ans[0])).toBeCloseTo(top, 3);
    expect(n(ans[1])).toBeCloseTo(whole! - top, 3);
  },
  'box-path': (p, ans) => {
    const { a, b, c } = p.params;
    const A = [0, 0, c!];
    const G = [a!, b!, 0];
    // A と G を含まない6本の辺のどれかを通る
    const edges: [(t: number) => number[], number][] = [
      [(t) => [a!, 0, t], c!],
      [(t) => [a!, t, c!], b!],
      [(t) => [t, 0, 0], a!],
      [(t) => [0, t, 0], b!],
      [(t) => [0, b!, t], c!],
      [(t) => [t, b!, c!], a!],
    ];
    near(n(ans[0]), Math.min(...edges.map(([e, len]) => minPath(A, G, e, len))));
  },
  'cone-path': (p, ans) => {
    const { r, l } = p.params;
    const theta = (2 * Math.PI * r!) / l!;
    expect(theta).toBeLessThanOrEqual(Math.PI + 1e-9);
    near(n(ans[0]), dist([l!, 0], [l! * Math.cos(theta), l! * Math.sin(theta)]));
  },
  corner: (p, ans) => {
    const a = p.params.a!;
    const [A, B, D, E] = [[0, 0, 0], [a, 0, 0], [0, a, 0], [0, 0, a]];
    near(n(ans[0]), tetra(A!, B!, D!, E!));
    // 平面 x+y+z=a と原点の距離
    near(n(ans[1]), a / Math.hypot(1, 1, 1));
  },
  'b-sphere': (_p, ans) => {
    expect(n(ans[0])).toBeCloseTo(revolve((z) => Math.sqrt(9 - z * z), -3, 3), 4);
    near(n(ans[1]), 4 * 9);
  },
  'b-net': (_p, ans) => {
    near((n(ans[0]) / 360) * 2 * 9, 2 * 3);
    near(n(ans[1]), (n(ans[0]) / 360) * 81);
  },
  'b-slice': (_p, ans) => {
    const small = tetra([0, 0, 0], [4, 0, 0], [0, 4, 0], [0, 0, 2]);
    const big = tetra([0, 0, 0], [6, 0, 0], [0, 6, 0], [0, 0, 3]);
    const r = list(ans[0]);
    near(small / (big - small), r[0]! / r[1]!);
  },
} satisfies Record<string, Verifier>;
