import { expect } from 'vitest';
import type { TbProblem } from '../../types';

/** 画面に出る解答を欄の順に数値化したもの */
export type Answer = number | number[] | string | ((x: number, y: number) => number);
export type Verifier = (p: TbProblem, ans: Answer[]) => void;

export const n = (a: Answer | undefined): number => {
  if (typeof a !== 'number') throw new Error(`not a number: ${String(a)}`);
  return a;
};
export const list = (a: Answer | undefined): number[] => {
  if (!Array.isArray(a)) throw new Error(`not a list: ${String(a)}`);
  return a;
};
export const str = (a: Answer | undefined): string => {
  if (typeof a !== 'string') throw new Error(`not a choice: ${String(a)}`);
  return a;
};
export const fn = (a: Answer | undefined): ((x: number, y: number) => number) => {
  if (typeof a !== 'function') throw new Error('not an expression');
  return a;
};

export const near = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 7);

export function sameSet(actual: number[], expected: number[]) {
  const uniq = (v: number[]) =>
    [...v].sort((a, b) => a - b).filter((x, i, arr) => i === 0 || Math.abs(x - arr[i - 1]!) > 1e-7);
  const a = uniq(actual);
  const e = uniq(expected);
  expect(a.length).toBe(e.length);
  a.forEach((x, i) => near(x, e[i]!));
}

/** 2点間の距離（平面・空間） */
export const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));

/** 多角形の面積（座標から） */
export function area(pts: [number, number][]): number {
  let s = 0;
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length]!;
    s += x * v - u * y;
  });
  return Math.abs(s) / 2;
}

/** 区間内で f(x)=0 となる x を、刻んで符号変化と二分法で数値的にすべて探す */
export function roots(f: (x: number) => number, lo = -60, hi = 60, steps = 24000): number[] {
  const out: number[] = [];
  const h = (hi - lo) / steps;
  let x0 = lo;
  let y0 = f(x0);
  for (let i = 1; i <= steps; i += 1) {
    const x1 = lo + h * i;
    const y1 = f(x1);
    if (Math.abs(y1) < 1e-10) out.push(x1);
    else if (Math.abs(y0) >= 1e-10 && y0 * y1 < 0) {
      let a = x0;
      let b = x1;
      for (let k = 0; k < 60; k += 1) {
        const m = (a + b) / 2;
        if (f(a) * f(m) <= 0) b = m;
        else a = m;
      }
      out.push((a + b) / 2);
    }
    x0 = x1;
    y0 = y1;
  }
  return out;
}

/** 区間を細かく刻んだ最小値と最大値（端点と 0 を含む） */
export function extent(f: (x: number) => number, lo: number, hi: number): [number, number] {
  const values = [f(lo), f(hi)];
  if (lo <= 0 && hi >= 0) values.push(f(0));
  for (let i = 0; i <= 2000; i += 1) values.push(f(lo + ((hi - lo) * i) / 2000));
  return [Math.min(...values), Math.max(...values)];
}
