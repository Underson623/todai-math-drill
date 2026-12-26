import { factorSquare, gcd } from '../engine/mathUtils';

/** (p + q√r) / d を表す。r は平方因数を持たず、q = 0 なら r = 1、d > 0 */
export interface Surd {
  p: number;
  q: number;
  r: number;
  d: number;
}

export function surd(p: number, q = 0, r = 1, d = 1): Surd {
  if (![p, q, r, d].every(Number.isInteger) || d === 0 || r < 0) {
    throw new Error(`invalid surd ${p},${q},${r},${d}`);
  }
  const { out, inside } = factorSquare(r);
  let pp = p;
  let qq = q * out;
  let rr = inside;
  if (r === 0) qq = 0;
  if (rr === 1) {
    pp += qq;
    qq = 0;
  }
  if (qq === 0) rr = 1;
  const sign = d < 0 ? -1 : 1;
  const absD = Math.abs(d);
  const nums = [pp, qq].filter((n) => n !== 0).map(Math.abs);
  const div = nums.length === 0 ? absD : nums.reduce((g, n) => gcd(g, n), absD);
  return { p: (sign * pp) / div || 0, q: (sign * qq) / div || 0, r: rr, d: absD / div };
}

export const int = (n: number): Surd => surd(n);
export const frac = (n: number, d: number): Surd => surd(n, 0, 1, d);
/** (q√r)/d */
export const root = (q: number, r: number, d = 1): Surd => surd(0, q, r, d);

export function surdValue(s: Surd): number {
  return (s.p + s.q * Math.sqrt(s.r)) / s.d;
}

/** MathText 用の数式マークアップ（$ なし） */
export function tex(s: Surd): string {
  const { p, q, r, d } = s;
  const radical = (c: number) => `${c === 1 ? '' : c}\\sqrt{${r}}`;
  if (q === 0) {
    if (d === 1) return `${p}`;
    return `${p < 0 ? '-' : ''}\\frac{${Math.abs(p)}}{${d}}`;
  }
  if (p === 0) {
    const body = radical(Math.abs(q));
    const sign = q < 0 ? '-' : '';
    return d === 1 ? `${sign}${body}` : `${sign}\\frac{${body}}{${d}}`;
  }
  const top = `${p} ${q < 0 ? '-' : '+'} ${radical(Math.abs(q))}`;
  return d === 1 ? top : `\\frac{${top}}{${d}}`;
}

/** 解の組を表示する。共役な2解は ± にまとめる */
export function texSet(values: Surd[]): string {
  if (values.length === 2) {
    const [a, b] = values as [Surd, Surd];
    if (a.q !== 0 && a.p === b.p && a.d === b.d && a.r === b.r && a.q === -b.q) {
      const rad = `${Math.abs(a.q) === 1 ? '' : Math.abs(a.q)}\\sqrt{${a.r}}`;
      if (a.p === 0) return a.d === 1 ? `\\pm ${rad}` : `\\pm \\frac{${rad}}{${a.d}}`;
      const top = `${a.p} \\pm ${rad}`;
      return a.d === 1 ? top : `\\frac{${top}}{${a.d}}`;
    }
  }
  return values.map(tex).join(',\\ ');
}

/** テンキーで打てる形の文字列（テストと解答表示用） */
export function plain(s: Surd): string {
  const { p, q, r, d } = s;
  const radical = `${Math.abs(q) === 1 ? '' : Math.abs(q)}√${r}`;
  let top: string;
  if (q === 0) top = `${p}`;
  else if (p === 0) top = `${q < 0 ? '-' : ''}${radical}`;
  else top = `${p}${q < 0 ? '-' : '+'}${radical}`;
  if (d === 1) return top;
  return p !== 0 && q !== 0 ? `(${top})/${d}` : `${top}/${d}`;
}
