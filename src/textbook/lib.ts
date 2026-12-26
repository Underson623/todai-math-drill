/** 単元ファイル用の小さな補助 */
import type { Rng } from '../engine/types';
import { pick, randInt } from '../engine/mathUtils';
import type { Field, Params } from './types';
import { frac, int, tex, texSet } from './surd';
import type { Surd } from './surd';

export { pick, randInt, frac, int, tex, texSet };
export { gcd } from '../engine/mathUtils';
export { root, surd } from './surd';
export { geom, plot, grid, tape } from './figures';

/** 数値1つの欄。answer に整数を渡してもよい */
export function val(label: string, answer: Surd | number, suffix?: string): Field {
  return {
    type: 'value',
    label,
    answer: typeof answer === 'number' ? int(answer) : answer,
    ...(suffix ? { suffix } : {}),
  };
}

/** 2解など、順不同で答える欄 */
export function set(label: string, answers: (Surd | number)[]): Field {
  return { type: 'set', label, answers: answers.map((a) => (typeof a === 'number' ? int(a) : a)) };
}

export function ratio(label: string, ...parts: number[]): Field {
  return { type: 'ratio', label, answer: parts };
}

export function expr(
  label: string,
  canonical: string,
  form: 'expanded' | 'factored',
  minLinearFactors?: number,
): Field {
  return { type: 'expr', label, canonical, form, ...(minLinearFactors ? { minLinearFactors } : {}) };
}

/** 選択式の欄。options の並びは固定し、正解は内容で指定する */
export function choice(label: string, options: string[], answer: string): Field {
  const correct = options.indexOf(answer);
  if (correct < 0) throw new Error(`choice answer not in options: ${answer}`);
  return { type: 'choice', label, options, correct };
}

export function range(rng: Rng, min: number, max: number): number {
  return randInt(min, max, rng);
}

export function nonZero(rng: Rng, min: number, max: number): number {
  let v = 0;
  while (v === 0) v = randInt(min, max, rng);
  return v;
}

/** 係数つきの項。lead なら先頭の + を省く。term(-1,'x') = ' - x' */
export function term(coeff: number, v: string, lead = false): string {
  if (coeff === 0) return '';
  const abs = Math.abs(coeff);
  const sign = coeff < 0 ? (lead ? '-' : ' - ') : lead ? '' : ' + ';
  return `${sign}${abs === 1 && v ? '' : abs}${v}`;
}

/** ax²+bx+c の数式表示 */
export function quad(a: number, b: number, c: number, v = 'x'): string {
  const head = term(a, `${v}^2`, true);
  const mid = term(b, v, head === '');
  return `${head}${mid}${term(c, '', head === '' && mid === '')}` || '0';
}

export function linear(m: number, n: number, v = 'x'): string {
  const head = term(m, v, true);
  return `${head}${term(n, '', head === '')}` || '0';
}

/** (x + k) の形 */
export function paren(k: number, v = 'x'): string {
  return k === 0 ? v : `(${v}${term(k, '')})`;
}

/** 負の数にかっこをつける */
export function sgn(n: number): string {
  return n < 0 ? `(${n})` : `${n}`;
}

/** 積の式。因数の 1 は書かない */
export function times(...factors: (number | string)[]): string {
  return factors.map(String).filter((f) => f !== '1').join(' \\times ') || '1';
}

/** 「式 = 値」。式が値そのものになるときは値だけ */
export function equals(expression: string, value: number | string): string {
  return expression === `${value}` ? expression : `${expression} = ${value}`;
}

export function params(p: Params): Params {
  return p;
}
