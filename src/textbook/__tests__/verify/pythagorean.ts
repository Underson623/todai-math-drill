import { expect } from 'vitest';
import { area, dist, n, near, type Verifier } from './helpers';
import { angle, circleMeet, lineMeet, type P2 } from './geometry';

const tri = (ab: number, bc: number, ca: number) => {
  expect(ab + bc).toBeGreaterThan(ca);
  expect(bc + ca).toBeGreaterThan(ab);
  expect(ca + ab).toBeGreaterThan(bc);
  const B: P2 = [0, 0];
  const C: P2 = [bc, 0];
  const A = circleMeet(B, ab, C, ca);
  return { A, B, C };
};

export default {
  hypotenuse: (p, ans) => near(n(ans[0]), dist([p.params.a!, 0], [0, p.params.b!])),
  leg: (p, ans) => {
    const { a, c } = p.params;
    const x = n(ans[0]);
    near(dist([a!, 0], [0, x]), c!);
    expect(x).toBeGreaterThan(0);
  },
  special: (p, ans) => {
    const { len, kind } = p.params;
    if (kind === 0) near(n(ans[0]), dist([0, 0], [len!, len!]));
    else {
      const { A } = tri(len!, len!, len!);
      near(n(ans[0]), A[1]);
    }
  },
  distance: (p, ans) => {
    const { x1, y1, x2, y2 } = p.params;
    near(n(ans[0]), dist([x1!, y1!], [x2!, y2!]));
  },
  'triangle-area': (p, ans) => {
    const { ab, bc, ca } = p.params;
    const { A, B, C } = tri(ab!, bc!, ca!);
    near(n(ans[0]), area([A, B, C]));
  },
  tangent: (p, ans) => {
    const { r, d } = p.params;
    const A = circleMeet([0, 0], r!, [d! / 2, 0], d! / 2);
    near(angle([0, 0], A, [d!, 0]), 90);
    near(n(ans[0]), dist(A, [d!, 0]));
  },
  fold: (p, ans) => {
    const { ab, ad } = p.params;
    const bf = n(ans[0]);
    const ce = n(ans[1]);
    expect(bf).toBeGreaterThan(0);
    expect(bf).toBeLessThan(ad!);
    expect(ce).toBeGreaterThan(0);
    expect(ce).toBeLessThan(ab!);
    const A: P2 = [0, ab!];
    const D: P2 = [ad!, ab!];
    const E: P2 = [ad!, ce];
    const F: P2 = [bf, 0];
    near(dist(A, F), dist(A, D));
    near(dist(E, F), dist(E, D));
  },
  'b-equilateral': (_p, ans) => {
    const { A, B, C } = tri(6, 6, 6);
    near(n(ans[0]), area([A, B, C]));
  },
  'b-altitude': (_p, ans) => {
    const { A, B, C } = tri(7, 6, 5);
    near(n(ans[0]), A[0]);
    near(n(ans[1]), area([A, B, C]));
  },
  'b-incircle': (_p, ans) => {
    const { A, B, C } = tri(7, 9, 8);
    // 内心から辺ABに下ろした垂線の足までの距離
    const I: P2 = [
      (9 * A[0] + 8 * B[0] + 7 * C[0]) / 24,
      (9 * A[1] + 8 * B[1] + 7 * C[1]) / 24,
    ];
    const F = lineMeet(A, B, I, [I[0] - (B[1] - A[1]), I[1] + (B[0] - A[0])]);
    near(n(ans[0]), dist(A, F));
  },
  'b-two-radii': (_p, ans) => {
    const { A, B, C } = tri(13, 14, 15);
    near(n(ans[0]), (2 * area([A, B, C])) / (13 + 14 + 15));
    // 外心は BC の垂直二等分線と AB の垂直二等分線の交点
    const M: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const O = lineMeet([7, 0], [7, 1], M, [M[0] - (B[1] - A[1]), M[1] + (B[0] - A[0])]);
    near(n(ans[1]), dist(O, A));
    near(dist(O, B), dist(O, C));
  },
} satisfies Record<string, Verifier>;
