import { expect } from 'vitest';
import { area, extent, list, n, near, roots, sameSet, type Verifier } from './helpers';

export default {
  'two-points': (p, ans) => {
    const { x1, y1, x2, y2 } = p.params;
    expect(x1).not.toBe(x2);
    near(n(ans[0]) * x1! + n(ans[1]), y1!);
    near(n(ans[0]) * x2! + n(ans[1]), y2!);
  },
  domain: (p, ans) => {
    const { a, b, p: lo, q: hi } = p.params;
    const [min, max] = extent((x) => a! * x + b!, lo!, hi!);
    near(n(ans[0]), min);
    near(n(ans[1]), max);
  },
  meet: (p, ans) => {
    const { a, b, c, d } = p.params;
    expect(a).not.toBe(c);
    near(n(ans[1]), a! * n(ans[0]) + b!);
    near(n(ans[1]), c! * n(ans[0]) + d!);
  },
  'domain-reverse': (p, ans) => {
    const { sign, p: x1, q: x2, lo, hi } = p.params;
    const a = n(ans[0]);
    expect(Math.sign(a)).toBe(sign);
    const [min, max] = extent((x) => a * x + n(ans[1]), x1!, x2!);
    near(min, lo!);
    near(max, hi!);
  },
  bisector: (p, ans) => {
    const { px, py, x1, x2 } = p.params;
    const m = n(ans[0]);
    const k = n(ans[1]);
    expect(py).toBeGreaterThan(0);
    near(m * px! + k, py!);
    const foot = -k / m;
    expect(foot).toBeGreaterThan(x1!);
    expect(foot).toBeLessThan(x2!);
    const left = area([[px!, py!], [x1!, 0], [foot, 0]]);
    const right = area([[px!, py!], [foot, 0], [x2!, 0]]);
    near(left, right);
  },
  moving: (p, ans) => {
    const { a, b, s } = p.params;
    // 座標で P を動かして面積を数値的に測る
    const at = (t: number): [number, number] => {
      const d = 2 * t;
      if (d <= a!) return [0, a! - d];
      if (d <= a! + b!) return [d - a!, 0];
      return [b!, d - a! - b!];
    };
    const f = (t: number) => area([[0, a!], at(t), [b!, a!]]) - s!;
    sameSet(list(ans[0]), roots(f, 0, (2 * a! + b!) / 2, 20000));
  },
  triangle: (p, ans) => {
    const { m1, n1, m2, n2 } = p.params;
    const x = (n2! - n1!) / (m1! - m2!);
    near(n(ans[0]), area([[x, m1! * x + n1!], [-n1! / m1!, 0], [-n2! / m2!, 0]]));
    expect(n(ans[0])).toBeGreaterThan(0);
  },
  'b-line': (_p, ans) => {
    const a = (-2 - 6) / 4;
    const b = 6 + a;
    near(n(ans[0]), area([[0, 0], [-b / a, 0], [0, b]]));
  },
  'b-bisect': (_p, ans) => {
    const m = n(ans[0]);
    const k = n(ans[1]);
    near(2 * m + k, 8);
    near(area([[2, 8], [-2, 0], [-k / m, 0]]), area([[2, 8], [-k / m, 0], [10, 0]]));
  },
  'b-three-lines': (_p, ans) => {
    const found: number[] = [];
    for (let i = -600; i <= 600; i += 1) {
      const a = i / 60;
      const lines: [number, number][] = [[1, 1], [-2, 7], [a, 0]];
      const pts: [number, number][] = [];
      for (const [i1, i2] of [[0, 1], [1, 2], [2, 0]]) {
        const [m1, k1] = lines[i1!]!;
        const [m2, k2] = lines[i2!]!;
        if (Math.abs(m1 - m2) < 1e-9) break;
        const x = (k2 - k1) / (m1 - m2);
        pts.push([x, m1 * x + k1]);
      }
      if (pts.length < 3 || area(pts) < 1e-9) found.push(a);
    }
    sameSet(list(ans[0]), found);
  },
} satisfies Record<string, Verifier>;
