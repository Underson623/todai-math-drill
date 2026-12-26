import { expect } from 'vitest';
import { dist, n, near, str, list, type Verifier } from './helpers';
import { angle, circleMeet, lineMeet, onCircle, type P2 } from './geometry';

/** '∠PBC' を座標から測る */
const measure = (pts: Record<string, P2>, name: string) => {
  const [a, v, b] = name.replace('∠', '') as unknown as [string, string, string];
  return angle(pts[a]!, pts[v]!, pts[b]!);
};

const chords = (a: number, b: number, c: number, d: number) => {
  const [A, B, C, D] = [a, b, c, d].map((t) => onCircle(t)) as [P2, P2, P2, P2];
  return { A, B, C, D, P: lineMeet(A, C, B, D) };
};

export default {
  central: (p, ans) => {
    const arc = p.params.forward ? p.params.shown! : p.params.shown! * 2;
    expect(arc).toBeGreaterThan(0);
    expect(arc).toBeLessThan(180);
    const inscribed = angle(onCircle(270 - arc / 2), onCircle(95), onCircle(270 + arc / 2));
    near(n(ans[0]), p.params.forward ? inscribed : angle(onCircle(270 - arc / 2), [0, 0], onCircle(270 + arc / 2)));
  },
  diameter: (p, ans) => {
    const b = p.params.b!;
    const A: P2 = [-10, 0];
    const B: P2 = [10, 0];
    const C = onCircle(180 - 2 * b);
    near(angle(A, B, C), b);
    near(n(ans[0]), angle(B, A, C));
  },
  'chord-angle': (p, ans) => {
    const { abd, bdc } = p.params;
    // 弧の大きさから4点を置く: 弧AD = 2∠ABD, 弧BC = 2∠BDC
    const A = onCircle(150);
    const D = onCircle(150 - 2 * abd!);
    const B = onCircle(230);
    const C = onCircle(230 + 2 * bdc!);
    near(angle(A, B, D), abd!);
    near(angle(B, D, C), bdc!);
    near(n(ans[0]), angle(B, lineMeet(A, C, B, D), C));
  },
  'chord-length': (p, ans) => {
    const { pa, pb, pd } = p.params;
    const pc = n(ans[0]);
    // P で 60° に交わる2直線上に点を置き、4点が同一円周上にあることを確かめる
    const u = [Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)];
    const A: P2 = [-pa!, 0];
    const C: P2 = [pc, 0];
    const B: P2 = [-pb! * u[0]!, -pb! * u[1]!];
    const D: P2 = [pd! * u[0]!, pd! * u[1]!];
    near(angle(A, D, B), angle(A, C, B));
  },
  'proof-chords': (p, ans) => {
    const { a, b, c, d } = p.params;
    const pts = chords(a!, b!, c!, d!);
    near(measure(pts, '∠PAD'), measure(pts, str(ans[0])));
    expect(str(ans[1])).toBe('弧CDに対する円周角');
    near(measure(pts, '∠APD'), measure(pts, '∠BPC'));
    expect(str(ans[2])).toBe('対頂角');
    expect(str(ans[3])).toBe('2組の角がそれぞれ等しい');
  },
  'diameter-chords': (p, ans) => {
    const { ac, cp, pd } = p.params;
    // C を直角の頂点にして座標を作る
    const C: P2 = [0, 0];
    const A: P2 = [0, ac!];
    const P: P2 = [cp!, 0];
    const len = Math.hypot(cp!, -ac!);
    const D: P2 = [P[0] + (cp! / len) * pd!, (-ac! / len) * pd!];
    // B は直線CP上で ∠ADB = 90°
    const t = ((D[0] - A[0]) * D[0] + (D[1] - A[1]) * D[1]) / (D[0] - A[0]);
    const B: P2 = [t, 0];
    near(angle(A, D, B), 90);
    near(angle(A, C, B), 90);
    expect(t).toBeGreaterThan(cp!);
    near(n(ans[0]), dist(P, B));
    near(n(ans[1]), Math.abs((B[0] - P[0]) * (D[1] - P[1])) / 2);
  },
  'b-central': (_p, ans) => near(n(ans[0]), angle(onCircle(208), onCircle(90), onCircle(332))),
  'b-bisector-proof': (_p, ans) => {
    const A = onCircle(100);
    const B = onCircle(200);
    const C = onCircle(340);
    const D = onCircle((200 + 340) / 2);
    const pts = { A, B, C, D, E: lineMeet(A, D, B, C) };
    near(measure(pts, '∠BAD'), measure(pts, str(ans[0])));
    near(measure(pts, '∠BAD'), measure(pts, '∠DAC'));
    near(measure(pts, '∠ADB'), measure(pts, str(ans[2])));
  },
  'b-bisector-length': (_p, ans) => {
    // AB=6, AC=4, AE=3 の三角形を作る: 二等分線の半角は cosθ = AE(AB+AC)/(2·AB·AC)
    const th = Math.acos((3 * 10) / (2 * 6 * 4));
    const A: P2 = [0, 0];
    const B: P2 = [6 * Math.cos(th), 6 * Math.sin(th)];
    const C: P2 = [4 * Math.cos(th), -4 * Math.sin(th)];
    const E = lineMeet(A, [1, 0], B, C);
    near(E[0], 3);
    // 円ABCと直線AE(x軸)の交点D
    const d = 2 * (B[0] * C[1] - B[1] * C[0]);
    const ux = (36 * C[1] - 16 * B[1]) / d;
    const D: P2 = [2 * ux, 0];
    near(n(ans[0]), dist(A, D));
    const tri = (p: P2, q: P2, r: P2) => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
    const r = list(ans[1]);
    near(tri(A, B, D) / tri(A, E, C), r[0]! / r[1]!);
  },
  'b-tangent-like': (_p, ans) => {
    const A = circleMeet([0, 0], 5, [0, 3], 4);
    const B: P2 = [-A[0], A[1]];
    const C: P2 = [-A[0], -A[1]];
    near(n(ans[0]), dist(A, B));
    near(n(ans[1]), dist(B, C));
  },
} satisfies Record<string, Verifier>;
