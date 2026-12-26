import { expect } from 'vitest';
import { n, near, str, type Verifier } from './helpers';

/** 選択肢の式を n=具体値 で計算する */
const at = (expr: string, v: number) => {
  const js = expr
    .replace(/−/g, '-')
    .replace(/²/g, '**2')
    .replace(/(\d)(?=[n(])/g, '$1*');
  return new Function('n', `return ${js};`)(v) as number;
};
const samples = [-9, -4, -1, 0, 1, 2, 5, 12];
const mod = (a: number, d: number) => ((a % d) + d) % d;

export default {
  digits: (p, ans) => {
    const { a, b, plus } = p.params;
    const x = 10 * a! + b!;
    const y = 10 * b! + a!;
    expect(a).toBeGreaterThan(b!);
    near(n(ans[0]) * (plus ? 11 : 9), plus ? x + y : x - y);
  },
  represent: (p, ans) => {
    const { d, r } = p.params;
    for (const v of samples) expect(mod(at(str(ans[0]), v), d!)).toBe(r);
    // すべての該当する整数を表せる
    const values = new Set(Array.from({ length: 101 }, (_, i) => at(str(ans[0]), i - 50)));
    for (let k = -100; k <= 100; k += 1) if (mod(k, d!) === r) expect(values.has(k)).toBe(true);
  },
  remainder: (p, ans) => {
    const { d, r, s, product } = p.params;
    for (const m of [0, 1, 4, 11]) {
      for (const k of [0, 2, 3, 9]) {
        const A = d! * m + r!;
        const B = d! * k + s!;
        expect(mod(product ? A * B : A + B, d!)).toBe(n(ans[0]));
      }
    }
  },
  'proof-consecutive': (p, ans) => {
    const k = p.params.k!;
    for (const v of samples) {
      let sum = 0;
      for (let i = 0; i < k; i += 1) sum += v - (k - 1) / 2 + i;
      expect(at(str(ans[0]), v)).toBe(sum);
    }
    expect(str(ans[1])).toBe('n は整数');
  },
  'proof-square-diff': (p, ans) => {
    const k = p.params.k!;
    for (const v of samples) {
      const diff = (v + k) ** 2 - (v - k) ** 2;
      expect(at(str(ans[0]), v)).toBe(diff);
      expect(4 * k * at(str(ans[1]), v)).toBe(diff);
    }
  },
  'proof-remainder': (p, ans) => {
    const { d, r, s } = p.params;
    const inside = /AB = \d+\((.+)\) \+ \$ ア/.exec(p.prompt)![1]!;
    const f = new Function('m', 'n', `return ${inside.replace(/mn/g, '*m*n').replace(/(\d)(?=[mn])/g, '$1*')};`) as (m: number, n: number) => number;
    for (const m of [0, 1, 4, 11]) {
      for (const k of [0, 2, 3, 9]) {
        const product = (d! * m + r!) * (d! * k + s!);
        expect(d! * f(m, k) + Number(str(ans[0]))).toBe(product);
      }
    }
    expect(Number(str(ans[0]))).toBeLessThan(d!);
  },
  'b-two-digit': (_p, ans) => {
    const expr = str(ans[0]).replace(/−/g, '-');
    const f = new Function('a', 'b', `return ${expr};`) as (a: number, b: number) => number;
    for (let x = 10; x < 100; x += 1) {
      const a = Math.floor(x / 10);
      const b = x % 10;
      expect(9 * f(a, b)).toBe(x - (10 * b + a));
    }
  },
  'b-even-product': (_p, ans) => {
    for (const v of samples) {
      const value = 2 * v * (2 * v + 2) + 1;
      expect(at(str(ans[0]).replace('4n**2', '4*n**2'), v)).toBe(value);
      expect(at(str(ans[1]), v)).toBe(value);
    }
  },
  'b-six': (_p, ans) => {
    const two = Number(str(ans[0]));
    const three = Number(str(ans[1]));
    for (let k = 1; k <= 200; k += 1) {
      const trio = [k, k + 1, k + 2];
      expect(trio.some((x) => x % two === 0)).toBe(true);
      expect(trio.filter((x) => x % three === 0)).toHaveLength(1);
    }
  },
  'b-odd-squares': (_p, ans) => {
    for (let m = 1; m < 20; m += 1) {
      for (let k = 0; k < m; k += 1) {
        const factor = new Function('m', 'n', `return ${str(ans[0])};`)(m, k) as number;
        expect((2 * m + 1) ** 2 - (2 * k + 1) ** 2).toBe(4 * (m - k) * factor);
        expect((m - k) % 2 === 0 || factor % 2 === 0).toBe(true);
      }
    }
    expect(str(ans[1])).toBe('偶数');
  },
} satisfies Record<string, Verifier>;
