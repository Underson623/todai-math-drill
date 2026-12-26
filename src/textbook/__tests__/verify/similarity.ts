import { expect } from 'vitest';
import { area, dist, list, n, near, str, type Verifier } from './helpers';
import { angle, circleMeet, lineMeet, type P2 } from './geometry';

const lerp = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

/** 一般の形の平行四辺形を座標に置く */
const relay = (m: number, k: number) => {
  const A: P2 = [2, 7];
  const B: P2 = [0, 0];
  const C: P2 = [11, 0];
  const D: P2 = [13, 7];
  const E = lerp(B, C, m / (m + k));
  const P = lineMeet(A, E, B, D);
  return { ratio: area([A, B, C, D]) / area([P, B, E]) };
};

export default {
  parallel: (p, ans) => {
    const { ad, db, bc } = p.params;
    const A: P2 = [2, 9];
    const B: P2 = [0, 0];
    const C: P2 = [bc!, 0];
    const t = ad! / (ad! + db!);
    near(n(ans[0]), dist(lerp(A, B, t), lerp(A, C, t)));
  },
  sandglass: (p, ans) => {
    const { ab, cd, ao } = p.params;
    const D: P2 = [0, 0];
    const C: P2 = [cd!, 0];
    const A: P2 = [1, 5];
    const B: P2 = [1 + ab!, 5];
    const O = lineMeet(A, C, B, D);
    near(n(ans[0]), ao! * (dist(O, C) / dist(A, O)));
    expect(ao!).toBeGreaterThan(0);
  },
  'area-ratio': (p, ans) => {
    const { m, n: k, s } = p.params;
    const tri = (scale: number) => area([[0, 0], [4 * scale, 0], [scale, 3 * scale]]);
    near(n(ans[0]), (s! * tri(k!)) / tri(m!));
  },
  'base-ratio': (p, ans) => {
    const { m, n: k, s } = p.params;
    const A: P2 = [1, 5];
    const B: P2 = [0, 0];
    const C: P2 = [8, 0];
    const D = lerp(B, C, m! / (m! + k!));
    near(n(ans[0]), (s! * area([A, D, C])) / area([A, B, C]));
  },
  relay: (p, ans) => near(n(ans[0]), relay(p.params.m!, p.params.n!).ratio * p.params.pbe!),
  trapezoid: (p, ans) => {
    const { a, b, s } = p.params;
    const B: P2 = [0, 0];
    const C: P2 = [b!, 0];
    const A: P2 = [1, 3];
    const D: P2 = [1 + a!, 3];
    const P = lineMeet(A, C, B, D);
    near(n(ans[0]), (s! * area([A, B, C, D])) / area([P, A, D]));
  },
  'proof-shared': (p, ans) => {
    const { ab, ad } = p.params;
    const ac = n(ans[3]);
    expect(ad!).toBeLessThan(ab!);
    // ∠BAC = 70° で C を置き、仮定の角が等しくなることを座標で確かめる
    const A: P2 = [0, 0];
    const B: P2 = [ab!, 0];
    const D: P2 = [ad!, 0];
    const th = (70 * Math.PI) / 180;
    const C: P2 = [ac * Math.cos(th), ac * Math.sin(th)];
    near(angle(A, B, C), angle(A, C, D));
    expect(str(ans[0])).toContain('∠CAD');
    expect(str(ans[1])).toBe('∠ABC = ∠ACD');
    expect(str(ans[2])).toBe('2組の角がそれぞれ等しい');
  },
  'b-midpoint': (_p, ans) => {
    const A = circleMeet([0, 0], 9, [14, 0], 11);
    const B: P2 = [0, 0];
    const C: P2 = [14, 0];
    const M = lerp(A, B, 0.5);
    const N = lerp(A, C, 0.5);
    near(n(ans[0]), dist(M, N));
    near(n(ans[1]), (6 * area([M, B, C, N])) / area([A, M, N]));
  },
  'b-two-sides': (_p, ans) => {
    const A: P2 = [3, 8];
    const B: P2 = [0, 0];
    const C: P2 = [10, 0];
    near(n(ans[0]), (60 * area([A, lerp(A, B, 0.4), lerp(A, C, 0.75)])) / area([A, B, C]));
  },
  'b-trapezoid-line': (_p, ans) => {
    const B: P2 = [0, 0];
    const C: P2 = [9, 0];
    const A: P2 = [2, 4];
    const D: P2 = [5, 4];
    const P = lineMeet(A, C, B, D);
    const E = lineMeet(A, B, P, [P[0] + 1, P[1]]);
    const F = lineMeet(D, C, P, [P[0] + 1, P[1]]);
    near(n(ans[0]), dist(E, F));
  },
  'b-cevians': (_p, ans) => {
    const A: P2 = [2, 9];
    const B: P2 = [0, 0];
    const C: P2 = [11, 0];
    const D = lerp(A, B, 1 / 3);
    const E = lerp(A, C, 3 / 4);
    const P = lineMeet(B, E, C, D);
    const [bp, pe] = list(ans[0]);
    near(bp! / pe!, dist(B, P) / dist(P, E));
    near(n(ans[1]), (45 * area([P, B, C])) / area([A, B, C]));
  },
} satisfies Record<string, Verifier>;
