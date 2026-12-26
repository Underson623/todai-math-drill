import { expect } from 'vitest';
import { n, near, type Verifier } from './helpers';

export default {
  elimination: (p, ans) => {
    const { a, b, c, d, e, f } = p.params;
    const x = n(ans[0]);
    const y = n(ans[1]);
    near(a! * x + b! * y, e!);
    near(c! * x + d! * y, f!);
    expect(a! * d! - b! * c!).not.toBe(0);
  },
  substitution: (p, ans) => {
    const { m, k, a, b, e } = p.params;
    const x = n(ans[0]);
    const y = n(ans[1]);
    near(y, m! * x + k!);
    near(a! * x + b! * y, e!);
    expect(a! + b! * m!).not.toBe(0);
  },
  time: (p, ans) => {
    const { walk, run, total, dist } = p.params;
    const t = n(ans[0]);
    const u = n(ans[1]);
    expect(t).toBeGreaterThan(0);
    expect(u).toBeGreaterThan(0);
    near(t + u, total!);
    near(walk! * t + run! * u, dist!);
  },
  pond: (p, ans) => {
    const { lap, meet, overtake } = p.params;
    const x = n(ans[0]);
    const y = n(ans[1]);
    expect(x).toBeGreaterThan(y);
    expect(y).toBeGreaterThan(0);
    near(x * meet! + y * meet!, lap!);
    near(x * overtake! - y * overtake!, lap!);
  },
  bridge: (p, ans) => {
    const { bridge, tunnel, t1, t2 } = p.params;
    const v = n(ans[0]);
    const len = n(ans[1]);
    expect(bridge).toBeGreaterThan(0);
    expect(tunnel).toBeGreaterThan(bridge!);
    expect(len).toBeGreaterThan(0);
    near((bridge! + len) / v, t1!);
    near((tunnel! + len) / v, t2!);
  },
  slope: (p, ans) => {
    const { up, down, goN, goD, backN, backD } = p.params;
    const a = n(ans[0]);
    const b = n(ans[1]);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(up!);
    near(a / up! + b / down!, goN! / goD!);
    near(b / up! + a / down!, backN! / backD!);
  },
  'b-walk-run': (_p, ans) => near(n(ans[0]) / 4 + (18 - n(ans[0])) / 12, 2.5),
  'b-digits': (_p, ans) => {
    const found = [];
    for (let k = 10; k < 100; k += 1) {
      const a = Math.floor(k / 10);
      const b = k % 10;
      if (a + b === 11 && 10 * b + a - k === 27) found.push(k);
    }
    expect([n(ans[0])]).toEqual(found);
  },
  'b-meet-time': (_p, ans) => {
    const t = n(ans[0]);
    near(180 * t, 60 * (t + 8));
    near(n(ans[1]), 180 * t);
  },
  'b-after-meet': (_p, ans) => {
    const t = n(ans[0]);
    const ta = n(ans[1]);
    near(ta, t + 4);
    // 道のりを 1 とすると分速は 1/全体の時間。出会いは速さの和で決まる
    near(1 / (1 / ta + 1 / (t + 9)), t);
  },
} satisfies Record<string, Verifier>;
