import { gradeAnswer, normalizeRawInput } from '../engine/grader';
import { gcd, isSquareFree } from '../engine/mathUtils';
import type { Field } from './types';
import type { Surd } from './surd';
import { surdValue } from './surd';

export type TbStatus = 'correct' | 'incorrect' | 'needs_simplification' | 'format';

export interface TbGrade {
  status: TbStatus;
  message: string;
}

export const DECIMAL_GUIDE =
  '小数ではなく分数で答えてください（例：7.5 は 15/2）。まだ採点していません';
export const COMMA_GUIDE =
  '「7,5」のような書き方は読み取れません。小数は分数で入力してください（例：15/2）。まだ採点していません';
const SIMPLIFY_MSG = '値は合っています。約分・有理化・根号の整理をして入力し直してください';

// ---- 式の読み取り（整数・√・四則・かっこ） --------------------------------

type Node =
  | { k: 'num'; v: number }
  | { k: 'sqrt'; v: number }
  | { k: 'neg'; a: Node }
  | { k: 'add'; terms: { sign: 1 | -1; node: Node }[] }
  | { k: 'mul'; a: Node; b: Node }
  | { k: 'div'; a: Node; b: Node };

function parse(src: string): Node | null {
  let i = 0;
  const peek = () => src[i];

  function number(): number | null {
    const m = /^\d+/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    const v = Number(m[0]);
    return v <= 1_000_000 ? v : null;
  }

  function factor(): Node | null {
    const c = peek();
    if (c === '-' || c === '+') {
      i += 1;
      const a = factor();
      if (!a) return null;
      return c === '-' ? { k: 'neg', a } : a;
    }
    if (c === '(') {
      i += 1;
      const e = sum();
      if (!e || peek() !== ')') return null;
      i += 1;
      return e;
    }
    if (c === '√') {
      i += 1;
      const paren = peek() === '(';
      if (paren) i += 1;
      const v = number();
      if (v === null) return null;
      if (paren) {
        if (peek() !== ')') return null;
        i += 1;
      }
      return { k: 'sqrt', v };
    }
    const v = number();
    return v === null ? null : { k: 'num', v };
  }

  function product(): Node | null {
    let left = factor();
    while (left) {
      const c = peek();
      if (c === '*' || c === '×' || c === '/') {
        i += 1;
        const right = factor();
        if (!right) return null;
        left = { k: c === '/' ? 'div' : 'mul', a: left, b: right };
      } else if (c === '√' || c === '(') {
        const right = factor();
        if (!right) return null;
        left = { k: 'mul', a: left, b: right };
      } else break;
    }
    return left;
  }

  function sum(): Node | null {
    const first = product();
    if (!first) return null;
    const terms: { sign: 1 | -1; node: Node }[] = [{ sign: 1, node: first }];
    while (peek() === '+' || peek() === '-') {
      const sign = peek() === '-' ? -1 : 1;
      i += 1;
      const node = product();
      if (!node) return null;
      terms.push({ sign, node });
    }
    return terms.length === 1 ? first : { k: 'add', terms };
  }

  const result = sum();
  return result && i === src.length ? result : null;
}

function evaluate(n: Node): number {
  switch (n.k) {
    case 'num':
      return n.v;
    case 'sqrt':
      return Math.sqrt(n.v);
    case 'neg':
      return -evaluate(n.a);
    case 'add':
      return n.terms.reduce((s, t) => s + t.sign * evaluate(t.node), 0);
    case 'mul':
      return evaluate(n.a) * evaluate(n.b);
    case 'div':
      return evaluate(n.a) / evaluate(n.b);
  }
}

/** 「整数」「√n」「整数√n」の形なら {coeff, rad} を返す */
function monomial(n: Node): { coeff: number; rad: number } | null {
  if (n.k === 'num') return { coeff: n.v, rad: 1 };
  if (n.k === 'sqrt') return n.v > 1 && isSquareFree(n.v) ? { coeff: 1, rad: n.v } : null;
  if (n.k === 'neg') {
    const m = monomial(n.a);
    return m && n.a.k !== 'neg' ? { coeff: -m.coeff, rad: m.rad } : null;
  }
  if (n.k === 'mul' && n.a.k === 'num' && n.b.k === 'sqrt' && n.a.v > 1) {
    const m = monomial(n.b);
    return m ? { coeff: n.a.v, rad: m.rad } : null;
  }
  if (n.k === 'mul' && n.a.k === 'neg') {
    const m = monomial({ k: 'mul', a: n.a.a, b: n.b });
    return m ? { coeff: -m.coeff, rad: m.rad } : null;
  }
  return null;
}

function sumParts(n: Node): { coeff: number; rad: number }[] | null {
  if (n.k === 'add') {
    const parts: { coeff: number; rad: number }[] = [];
    for (const t of n.terms) {
      const sub = sumParts(t.node);
      if (!sub) return null;
      parts.push(...sub.map((p) => ({ coeff: p.coeff * t.sign, rad: p.rad })));
    }
    return parts;
  }
  if (n.k === 'neg' && (n.a.k === 'div' || n.a.k === 'add')) {
    const sub = sumParts(n.a);
    return sub ? sub.map((p) => ({ coeff: -p.coeff, rad: p.rad })) : null;
  }
  if (n.k === 'div') {
    if (n.b.k !== 'num' || n.b.v <= 1) return null;
    const top = sumParts(n.a);
    if (!top || top.some((p) => p.coeff === 0)) return null;
    const g = top.reduce((acc, p) => gcd(acc, p.coeff), n.b.v);
    if (g !== 1) return null;
    // 分母付きの項は別の分母になるので、キーを分けて返す
    return top.map((p) => ({ coeff: p.coeff / (n.b as { v: number }).v, rad: p.rad }));
  }
  const m = monomial(n);
  return m ? [m] : null;
}

/** 約分・有理化・同類項の整理が済んだ書き方かどうか */
function isSimplified(n: Node): boolean {
  const parts = sumParts(n);
  if (!parts) return false;
  if (parts.length > 1 && parts.some((p) => p.coeff === 0)) return false;
  return new Set(parts.map((p) => p.rad)).size === parts.length;
}

interface Parsed {
  value: number;
  simplified: boolean;
}

/** 1つの欄の文字列を値の列にする。± は2値に展開する */
function parseValues(raw: string): Parsed[] | null {
  const s = normalizeRawInput(raw).replace(/∓/g, '±').replace(/\+-|-\+/g, '±');
  if (!s) return null;
  const out: Parsed[] = [];
  let depth = 0;
  let start = 0;
  const tokens: string[] = [];
  for (let i = 0; i <= s.length; i += 1) {
    if (s[i] === '(') depth += 1;
    if (s[i] === ')') depth -= 1;
    if (i === s.length || (s[i] === ',' && depth === 0)) {
      tokens.push(s.slice(start, i));
      start = i + 1;
    }
  }
  for (const token of tokens) {
    const t = token.replace(/^[a-z]=/i, '');
    const marks = (t.match(/±/g) ?? []).length;
    if (marks > 1) return null;
    const variants = marks === 1 ? [t.replace('±', '+'), t.replace('±', '-')] : [t];
    for (let v of variants) {
      if (marks === 1) v = v.replace(/^\+/, '').replace('(+', '(');
      const node = parse(v);
      if (!node) return null;
      const value = evaluate(node);
      if (!Number.isFinite(value)) return null;
      out.push({ value, simplified: isSimplified(node) });
    }
  }
  return out;
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));

/** 小数や「7,5」が入力されていれば、採点せずに案内を返す */
export function formatGuide(field: Field, raw: string): TbGrade | null {
  if (field.type === 'choice') return null;
  const s = normalizeRawInput(raw);
  if (/\d[.．。·]|[.．。·]\d/.test(s)) return { status: 'format', message: DECIMAL_GUIDE };
  if (field.type === 'value' && /\d,\d/.test(s)) return { status: 'format', message: COMMA_GUIDE };
  return null;
}

function matchSet(expected: Surd[], got: Parsed[]): boolean {
  const unique: Surd[] = [];
  for (const e of expected) {
    if (!unique.some((u) => close(surdValue(u), surdValue(e)))) unique.push(e);
  }
  const values = got.map((g) => g.value);
  // 重解は1個でも2個並べても正解にする
  if (values.length !== unique.length && values.length !== expected.length) return false;
  const rest = [...values];
  for (const e of values.length === expected.length ? expected : unique) {
    const idx = rest.findIndex((v) => close(v, surdValue(e)));
    if (idx < 0) return false;
    rest.splice(idx, 1);
  }
  return true;
}

export function gradeField(field: Field, raw: string): TbGrade {
  if (field.type === 'choice') {
    return raw === String(field.correct)
      ? { status: 'correct', message: '正解' }
      : { status: 'incorrect', message: '不正解' };
  }
  const guide = formatGuide(field, raw);
  if (guide) return guide;
  if (!raw.trim()) return { status: 'format', message: '解答を入力してください' };

  if (field.type === 'expr') {
    const result = gradeAnswer(
      {
        kind: 'expression',
        canonical: field.canonical,
        form: field.form,
        minLinearFactors: field.minLinearFactors,
      },
      [raw],
    );
    return { status: result.status, message: result.message };
  }

  if (field.type === 'ratio') {
    const parts = normalizeRawInput(raw).split(':');
    if (parts.length !== field.answer.length || !parts.every((p) => /^\d+$/.test(p) && Number(p) > 0)) {
      return { status: 'format', message: `整数の比を「:」で区切って入力してください（${field.answer.length}項）` };
    }
    const nums = parts.map(Number);
    const ok = nums.every((n, i) => n * field.answer[0]! === field.answer[i]! * nums[0]!);
    if (!ok) return { status: 'incorrect', message: '不正解' };
    if (nums.reduce((g, n) => gcd(g, n)) !== 1) {
      return { status: 'needs_simplification', message: '比は最も簡単な整数の比にしてください' };
    }
    return { status: 'correct', message: '正解' };
  }

  const parsed = parseValues(raw);
  if (!parsed) return { status: 'format', message: '式を読み取れません。入力を確認してください' };
  const ok =
    field.type === 'value'
      ? parsed.length === 1 && close(parsed[0]!.value, surdValue(field.answer))
      : matchSet(field.answers, parsed);
  if (!ok) return { status: 'incorrect', message: '不正解' };
  if (parsed.some((p) => !p.simplified)) {
    return { status: 'needs_simplification', message: SIMPLIFY_MSG };
  }
  return { status: 'correct', message: '正解' };
}

/** 全欄を採点する。案内・要簡単化があれば先に返し、記録しない */
export function gradeFields(fields: Field[], inputs: string[]): TbGrade & { perField: TbGrade[] } {
  const perField = fields.map((f, i) => gradeField(f, inputs[i] ?? ''));
  const pick =
    perField.find((g) => g.status === 'format') ??
    perField.find((g) => g.status === 'needs_simplification') ??
    perField.find((g) => g.status === 'incorrect') ??
    { status: 'correct' as const, message: '正解' };
  return { status: pick.status, message: pick.message, perField };
}
