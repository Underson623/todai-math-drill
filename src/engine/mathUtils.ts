import type { DifficultyLevel, RadicalValue, Rng } from './types';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b);
}

/** Extract largest square factor from positive integer n: n = out^2 * inside */
export function factorSquare(n: number): { out: number; inside: number } {
  const absN = Math.abs(Math.trunc(n));
  if (absN === 0) return { out: 0, inside: 1 };
  let out = 1;
  let inside = absN;
  for (let d = 2; d * d <= inside; d += 1) {
    while (inside % (d * d) === 0) {
      out *= d;
      inside /= d * d;
    }
  }
  return { out, inside };
}

export function isSquareFree(n: number): boolean {
  if (n <= 0 || !Number.isInteger(n)) return false;
  return factorSquare(n).out === 1;
}

/** Canonical simplified radical fraction: (num * sqrt(rad)) / den */
export function makeRadical(num: number, rad = 1, den = 1): RadicalValue {
  if (!Number.isFinite(num) || !Number.isFinite(rad) || !Number.isFinite(den) || den === 0) {
    throw new Error(`Invalid radical parameters: num=${num}, rad=${rad}, den=${den}`);
  }
  if (rad < 0) {
    throw new Error(`Negative radicand: ${rad}`);
  }
  if (num === 0 || rad === 0) {
    return { num: 0, rad: 1, den: 1 };
  }
  const sign = (num < 0 ? -1 : 1) * (den < 0 ? -1 : 1);
  const absNum = Math.abs(Math.trunc(num));
  const absDen = Math.abs(Math.trunc(den));
  const { out, inside } = factorSquare(rad);
  const totalNum = absNum * out;
  const g = gcd(totalNum, absDen);
  return {
    num: sign * (totalNum / g),
    rad: inside,
    den: absDen / g,
  };
}

export function intVal(n: number): RadicalValue {
  return makeRadical(n, 1, 1);
}

export function fracVal(num: number, den: number): RadicalValue {
  return makeRadical(num, 1, den);
}

export function radicalEquals(a: RadicalValue, b: RadicalValue): boolean {
  return a.num === b.num && a.rad === b.rad && a.den === b.den;
}

export function radicalToNumber(v: RadicalValue): number {
  return (v.num * Math.sqrt(v.rad)) / v.den;
}

export function formatRadicalLatex(v: RadicalValue): string {
  const { num, rad, den } = makeRadical(v.num, v.rad, v.den);
  if (num === 0) return '0';

  const sign = num < 0 ? '-' : '';
  const absNum = Math.abs(num);

  let numeratorStr = '';
  if (rad === 1) {
    numeratorStr = `${absNum}`;
  } else if (absNum === 1) {
    numeratorStr = `\\sqrt{${rad}}`;
  } else {
    numeratorStr = `${absNum}\\sqrt{${rad}}`;
  }

  if (den === 1) {
    return `${sign}${numeratorStr}`;
  }
  return `${sign}\\frac{${numeratorStr}}{${den}}`;
}

export function formatRadicalPlain(v: RadicalValue): string {
  const { num, rad, den } = makeRadical(v.num, v.rad, v.den);
  if (num === 0) return '0';
  const sign = num < 0 ? '-' : '';
  const absNum = Math.abs(num);
  const top = rad === 1 ? `${absNum}` : absNum === 1 ? `√${rad}` : `${absNum}√${rad}`;
  return den === 1 ? `${sign}${top}` : `${sign}${top}/${den}`;
}

export function formatSignedTerm(
  coeff: number,
  variable: string,
  isFirst = false,
): string {
  if (coeff === 0) return '';
  const abs = Math.abs(coeff);
  const sign = coeff < 0 ? (isFirst ? '-' : ' - ') : isFirst ? '' : ' + ';
  if (!variable) {
    return `${sign}${abs}`;
  }
  const numPart = abs === 1 ? '' : `${abs}`;
  return `${sign}${numPart}${variable}`;
}

export function formatQuadraticLatex(a: number, b: number, c: number, variable = 'x'): string {
  const parts: string[] = [];
  if (a !== 0) parts.push(formatSignedTerm(a, `${variable}^2`, true));
  if (b !== 0) parts.push(formatSignedTerm(b, variable, parts.length === 0));
  if (c !== 0) parts.push(formatSignedTerm(c, '', parts.length === 0));
  return parts.length > 0 ? parts.join('') : '0';
}

export function formatLinearLatex(a: number, b: number, variable = 'x'): string {
  const parts: string[] = [];
  if (a !== 0) parts.push(formatSignedTerm(a, variable, true));
  if (b !== 0) parts.push(formatSignedTerm(b, '', parts.length === 0));
  return parts.length > 0 ? parts.join('') : '0';
}

export function formatDifficultyStars(level: DifficultyLevel): string {
  return '★'.repeat(level) + '☆'.repeat(5 - level);
}

export function randInt(min: number, max: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[], rng: Rng = Math.random): T {
  const idx = Math.floor(rng() * items.length);
  const item = items[idx];
  if (item === undefined) {
    throw new Error('pick() called with empty array');
  }
  return item;
}

export function pickNonZero(min: number, max: number, rng: Rng = Math.random): number {
  const candidates: number[] = [];
  for (let i = min; i <= max; i += 1) {
    if (i !== 0) candidates.push(i);
  }
  return pick(candidates, rng);
}

export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/** 解き方の文（数式マークアップを使わない1行の文）の指数を上付き数字にする */
export const plainExponents = (text: string): string => text.replace(/\^2/g, '²').replace(/\^3/g, '³');
