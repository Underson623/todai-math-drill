import type { ExpectedAnswer, RadicalValue } from './types';
import { gcd, isSquareFree, makeRadical, radicalEquals } from './mathUtils';

export type GradeStatus = 'correct' | 'needs_simplification' | 'incorrect';

export interface GradeResult {
  status: GradeStatus;
  message: string;
}

export const NEEDS_SIMPLIFICATION_MSG =
  '値は合っていますが、最後まで簡単化（約分／有理化）してください';

export function normalizeRawInput(input: string): string {
  return input
    .trim()
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[−－ー―‐–—]/g, '-')
    .replace(/[＋]/g, '+')
    .replace(/[／÷]/g, '/')
    .replace(/[，、]/g, ',')
    .replace(/[：]/g, ':')
    .replace(/[＝]/g, '=')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[＜]/g, '<')
    .replace(/[＞]/g, '>')
    .replace(/²/g, '^2')
    .replace(/\s+/g, '');
}

interface ParsedRadical {
  value: RadicalValue;
  isSimplified: boolean;
}

/**
 * Parses a single radical/numeric term such as:
 *   "6√2", "-4√3", "12/√3", "4/2", "3√2/2", "√12", "2√8/4", "-5", "0"
 */
export function parseRadicalTerm(raw: string): ParsedRadical | null {
  const s = normalizeRawInput(raw);
  if (!s) return null;

  // Handle simple integer or signed integer directly
  if (/^[+-]?\d+$/.test(s)) {
    const n = Number.parseInt(s, 10);
    if (!Number.isSafeInteger(n)) return null;
    // Reject leading "+" as simplified? Accept "+3" as simplified or not - integer value is clear.
    const isSimplified = !s.startsWith('+');
    return { value: makeRadical(n, 1, 1), isSimplified };
  }

  // Split by at most one "/"
  const slashParts = s.split('/');
  if (slashParts.length > 2) return null;

  const parsePart = (part: string, allowSign: boolean) => {
    const cleaned = part.replace(/^\((.*)\)$/, '$1');
    if (!cleaned) return null;
    const pattern = allowSign
      ? /^([+-])?(?:(\d+))?(?:√(?:\((\d+)\)|(\d+)))?$/
      : /^()?(?:(\d+))?(?:√(?:\((\d+)\)|(\d+)))?$/;
    const m = cleaned.match(pattern);
    if (!m) return null;
    const signStr = m[1] ?? '';
    const coeffStr = m[2];
    const radStr = m[3] ?? m[4];
    if (coeffStr === undefined && radStr === undefined) return null;

    const sign = signStr === '-' ? -1 : 1;
    const coeff = coeffStr !== undefined ? Number.parseInt(coeffStr, 10) : 1;
    const rad = radStr !== undefined ? Number.parseInt(radStr, 10) : 1;
    if (!Number.isSafeInteger(coeff) || !Number.isSafeInteger(rad)) return null;

    const explicitOneBeforeRad = coeffStr === '1' && radStr !== undefined;
    const hasExplicitRad = radStr !== undefined;
    return {
      sign,
      signStr,
      coeff,
      rad,
      explicitOneBeforeRad,
      hasExplicitRad,
    };
  };

  const numPart = parsePart(slashParts[0] ?? '', true);
  if (!numPart) return null;

  if (slashParts.length === 1) {
    if (numPart.rad === 0) {
      return { value: makeRadical(0, 1, 1), isSimplified: false };
    }
    const val = makeRadical(numPart.sign * numPart.coeff, numPart.rad, 1);
    const isSimplified =
      numPart.signStr !== '+' &&
      !numPart.explicitOneBeforeRad &&
      !(numPart.hasExplicitRad && numPart.rad === 1) &&
      isSquareFree(numPart.rad) &&
      !(numPart.coeff === 0 && numPart.hasExplicitRad);
    return { value: val, isSimplified };
  }

  // Fraction form: numPart / denPart
  const denPart = parsePart(slashParts[1] ?? '', true);
  if (!denPart) return null;
  if (denPart.coeff === 0 || denPart.rad === 0) return null;

  // Rationalize: (numSign * numCoeff * √numRad) / (denSign * denCoeff * √denRad)
  // = (sign * numCoeff * √(numRad * denRad)) / (denCoeff * denRad)
  const totalSign = numPart.sign * denPart.sign;
  const combinedRad = numPart.rad * denPart.rad;
  const combinedDen = denPart.coeff * denPart.rad;
  const val = makeRadical(totalSign * numPart.coeff, combinedRad, combinedDen);

  const isSimplified =
    numPart.signStr !== '+' &&
    denPart.sign === 1 &&
    !denPart.hasExplicitRad &&
    denPart.coeff > 1 &&
    numPart.coeff !== 0 &&
    !numPart.explicitOneBeforeRad &&
    !(numPart.hasExplicitRad && numPart.rad === 1) &&
    isSquareFree(numPart.rad) &&
    gcd(numPart.coeff, denPart.coeff) === 1;

  return { value: val, isSimplified };
}

function stripVarPrefix(token: string): string {
  return token.replace(/^[a-z]=/i, '');
}

function parseRootList(raw: string): ParsedRadical[] | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support whitespace-separated two-root input (e.g. "-2 3", "3　-2") when no comma or ± is present
  if (!/[,，、±∓]/.test(trimmed)) {
    const spaceTokens = trimmed
      .split(/[\s\u3000]+/)
      .map((t) => stripVarPrefix(normalizeRawInput(t)))
      .filter((t) => t.length > 0);
    if (spaceTokens.length === 2) {
      const first = parseRadicalTerm(spaceTokens[0] ?? '');
      const second = parseRadicalTerm(spaceTokens[1] ?? '');
      if (first && second) return [first, second];
    }
  }

  let s = stripVarPrefix(normalizeRawInput(trimmed));
  if (!s) return null;

  // Handle "±...", "∓...", "+-...", "-+..." forms as a pair of (+term, -term)
  if (s.startsWith('+-') || s.startsWith('-+')) {
    s = `±${s.slice(2)}`;
  } else if (s.startsWith('∓')) {
    s = `±${s.slice(1)}`;
  }
  if (s.startsWith('±') && !s.includes(',')) {
    const body = s.slice(1);
    if (!body || body.startsWith('+') || body.startsWith('-')) return null;
    const parsed = parseRadicalTerm(body);
    if (!parsed) return null;
    if (parsed.value.num === 0) return null;
    const pos: ParsedRadical = {
      value: makeRadical(Math.abs(parsed.value.num), parsed.value.rad, parsed.value.den),
      isSimplified: parsed.isSimplified,
    };
    const neg: ParsedRadical = {
      value: makeRadical(-Math.abs(parsed.value.num), parsed.value.rad, parsed.value.den),
      isSimplified: parsed.isSimplified,
    };
    return [pos, neg];
  }

  const tokens = s
    .split(',')
    .map((t) => stripVarPrefix(t))
    .filter((t) => t.length > 0);
  if (tokens.length !== 2) return null;
  const first = parseRadicalTerm(tokens[0] ?? '');
  const second = parseRadicalTerm(tokens[1] ?? '');
  if (!first || !second) return null;
  return [first, second];
}

// ---------------------------------------------------------------------------
// Polynomial expression parser & evaluator (variables x, y; exponents ^2, ^3)
// ---------------------------------------------------------------------------

type ExprToken =
  | { type: 'num'; value: number }
  | { type: 'var'; name: 'x' | 'y' }
  | { type: 'op'; op: '+' | '-' | '*' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeExpr(raw: string): ExprToken[] | null {
  const s = normalizeRawInput(raw).toLowerCase();
  if (!s) return null;
  const rawTokens: ExprToken[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i]!;
    if (ch >= '0' && ch <= '9') {
      let j = i;
      while (j < s.length && s[j]! >= '0' && s[j]! <= '9') j += 1;
      rawTokens.push({ type: 'num', value: Number.parseInt(s.slice(i, j), 10) });
      i = j;
    } else if (ch === 'x' || ch === 'y') {
      rawTokens.push({ type: 'var', name: ch });
      i += 1;
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '^') {
      rawTokens.push({ type: 'op', op: ch });
      i += 1;
    } else if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i += 1;
    } else if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i += 1;
    } else {
      return null;
    }
  }

  // Insert implicit multiplication: e.g. 2x, 2(, )x, )(, xy, x(
  const tokens: ExprToken[] = [];
  for (let idx = 0; idx < rawTokens.length; idx += 1) {
    const curr = rawTokens[idx]!;
    if (idx > 0) {
      const prev = rawTokens[idx - 1]!;
      const prevCanMul = prev.type === 'num' || prev.type === 'var' || prev.type === 'rparen';
      const currCanMul = curr.type === 'var' || curr.type === 'lparen';
      if (prevCanMul && currCanMul) {
        tokens.push({ type: 'op', op: '*' });
      }
    }
    tokens.push(curr);
  }
  return tokens;
}

type EvalFn = (x: number, y: number) => number;

function parseExprToEval(raw: string): EvalFn | null {
  const tokens = tokenizeExpr(raw);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): EvalFn | null {
    let left: EvalFn | null = parseMul();
    if (!left) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        consume();
        const right: EvalFn | null = parseMul();
        if (!right) return null;
        const l: EvalFn = left;
        const r: EvalFn = right;
        left = tok.op === '+' ? (x, y) => l(x, y) + r(x, y) : (x, y) => l(x, y) - r(x, y);
      } else {
        break;
      }
    }
    return left;
  }

  function parseMul(): EvalFn | null {
    let left: EvalFn | null = parseUnary();
    if (!left) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && tok.op === '*') {
        consume();
        const right: EvalFn | null = parseUnary();
        if (!right) return null;
        const l: EvalFn = left;
        const r: EvalFn = right;
        left = (x, y) => l(x, y) * r(x, y);
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): EvalFn | null {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
      consume();
      const inner = parseUnary();
      if (!inner) return null;
      return tok.op === '-' ? (x, y) => -inner(x, y) : inner;
    }
    return parsePow();
  }

  function parsePow(): EvalFn | null {
    const base = parsePrimary();
    if (!base) return null;
    const tok = peek();
    if (tok && tok.type === 'op' && tok.op === '^') {
      consume();
      const expTok = consume();
      if (!expTok || expTok.type !== 'num' || expTok.value < 0 || expTok.value > 6) {
        return null;
      }
      const exp = expTok.value;
      return (x, y) => base(x, y) ** exp;
    }
    return base;
  }

  function parsePrimary(): EvalFn | null {
    const tok = consume();
    if (!tok) return null;
    if (tok.type === 'num') return () => tok.value;
    if (tok.type === 'var') return tok.name === 'x' ? (x) => x : (_x, y) => y;
    if (tok.type === 'lparen') {
      const inner = parseAddSub();
      if (!inner) return null;
      const close = consume();
      if (!close || close.type !== 'rparen') return null;
      return inner;
    }
    return null;
  }

  const fn = parseAddSub();
  if (!fn || pos !== tokens.length) return null;
  return fn;
}

const POLY_TEST_POINTS: readonly [number, number][] = [
  [2, 3],
  [-3, 5],
  [7, -2],
  [11, 13],
  [5, 7],
  [-4, -9],
  [13, 2],
];

function expressionsEquivalent(a: string, b: string): boolean {
  const fnA = parseExprToEval(a);
  const fnB = parseExprToEval(b);
  if (!fnA || !fnB) return false;
  for (const [x, y] of POLY_TEST_POINTS) {
    if (Math.abs(fnA(x, y) - fnB(x, y)) > 1e-6) {
      return false;
    }
  }
  return true;
}

/** Checks that an expanded expression has no parentheses and no uncombined like terms */
function isCleanExpandedForm(raw: string): boolean {
  const s = normalizeRawInput(raw).toLowerCase();
  if (s.includes('(') || s.includes(')')) return false;

  // Split into additive terms by top-level + / -
  const terms: string[] = [];
  let start = 0;
  for (let i = 1; i < s.length; i += 1) {
    if (s[i] === '+' || s[i] === '-') {
      terms.push(s.slice(start, i));
      start = i;
    }
  }
  terms.push(s.slice(start));

  const seenMonomials = new Set<string>();
  for (const term of terms) {
    const cleaned = term.replace(/^[+-]/, '');
    if (!cleaned) return false;
    const varPart = cleaned.replace(/^\d+/, '');
    // Normalize xy vs yx
    const key = varPart === 'yx' ? 'xy' : varPart;
    if (seenMonomials.has(key)) return false;
    seenMonomials.add(key);
  }
  return true;
}

/**
 * Inspects a top-level factored expression like `2(x+3)(x-3)` or `(x-4)^2`:
 * counts linear parenthesized factors (with multiplicity) and verifies no common
 * integer factor > 1 remains inside a parenthesized linear factor.
 */
function inspectFactoredForm(raw: string): {
  isProduct: boolean;
  linearFactorCount: number;
  hasUnfactoredCommonFactor: boolean;
} {
  const s = normalizeRawInput(raw).toLowerCase();
  if (!s.includes('(') || !s.includes(')')) {
    return { isProduct: false, linearFactorCount: 0, hasUnfactoredCommonFactor: false };
  }

  // Ensure no top-level + or - outside parentheses (except leading -)
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i]!;
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (depth === 0 && (ch === '+' || ch === '-') && i > 0) {
      return { isProduct: false, linearFactorCount: 0, hasUnfactoredCommonFactor: false };
    }
  }
  if (depth !== 0) {
    return { isProduct: false, linearFactorCount: 0, hasUnfactoredCommonFactor: false };
  }

  // Extract top-level parenthesized groups and optional ^k exponents
  let linearFactorCount = 0;
  let hasUnfactoredCommonFactor = false;
  let i = 0;
  while (i < s.length) {
    if (s[i] === '(') {
      let j = i + 1;
      let d = 1;
      while (j < s.length && d > 0) {
        if (s[j] === '(') d += 1;
        else if (s[j] === ')') d -= 1;
        j += 1;
      }
      const inside = s.slice(i + 1, j - 1);
      let mult = 1;
      if (s[j] === '^' && s[j + 1] && s[j + 1]! >= '0' && s[j + 1]! <= '9') {
        mult = Number.parseInt(s[j + 1]!, 10);
        j += 2;
      }
      // Check if inside contains ^2 (still quadratic inside parens)
      if (!inside.includes('^2') && !inside.includes('^3')) {
        linearFactorCount += mult;
        // Check common integer factor in `ax+b` or `ax+by`
        const m = inside.match(/^([+-]?\d*)x([+-]\d+)y?$/);
        if (m) {
          const c1Str = m[1] ?? '';
          const c1 =
            c1Str === '' || c1Str === '+' ? 1 : c1Str === '-' ? -1 : Number.parseInt(c1Str, 10);
          const c2 = Number.parseInt(m[2]!, 10);
          if (gcd(c1, c2) > 1) {
            hasUnfactoredCommonFactor = true;
          }
        }
      }
      i = j;
    } else {
      i += 1;
    }
  }

  return { isProduct: true, linearFactorCount, hasUnfactoredCommonFactor };
}

export function gradeAnswer(
  expected: ExpectedAnswer,
  rawInputs: string[],
): GradeResult {
  switch (expected.kind) {
    case 'radical': {
      const parsed = parseRadicalTerm(rawInputs[0] ?? '');
      if (!parsed) {
        return { status: 'incorrect', message: '入力形式を確認してください' };
      }
      if (!radicalEquals(parsed.value, expected.value)) {
        return { status: 'incorrect', message: '不正解' };
      }
      if (!parsed.isSimplified) {
        return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
      }
      return { status: 'correct', message: '正解' };
    }

    case 'two-roots': {
      const [e0, e1] = expected.values;
      const combined =
        rawInputs.length >= 2 && (rawInputs[1] ?? '').trim().length > 0
          ? `${rawInputs[0] ?? ''},${rawInputs[1] ?? ''}`
          : (rawInputs[0] ?? '');

      // Accept a single root input when the expected answer is a double root
      if (radicalEquals(e0, e1)) {
        const singleRaw = stripVarPrefix(normalizeRawInput(combined));
        if (singleRaw && !singleRaw.includes(',') && !/[±∓]/.test(singleRaw)) {
          const single = parseRadicalTerm(singleRaw);
          if (single && radicalEquals(single.value, e0)) {
            return single.isSimplified
              ? { status: 'correct', message: '正解' }
              : { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
          }
        }
      }

      const parsed = parseRootList(combined);
      if (!parsed || parsed.length !== 2) {
        return { status: 'incorrect', message: '2つの解をコンマまたは ± で入力してください' };
      }
      const [u0, u1] = parsed as [ParsedRadical, ParsedRadical];
      const directMatch = radicalEquals(u0.value, e0) && radicalEquals(u1.value, e1);
      const swapMatch = radicalEquals(u0.value, e1) && radicalEquals(u1.value, e0);
      if (!directMatch && !swapMatch) {
        return { status: 'incorrect', message: '不正解' };
      }
      if (!u0.isSimplified || !u1.isSimplified) {
        return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
      }
      return { status: 'correct', message: '正解' };
    }

    case 'pair':
    case 'range': {
      let s0 = rawInputs[0] ?? '';
      let s1 = rawInputs[1] ?? '';
      if (!s1.trim()) {
        const norm = normalizeRawInput(s0);
        if (expected.kind === 'range') {
          const ineqMatch = norm.match(/^(.+?)(?:<=|≦|≤)[a-z](?:<=|≦|≤)(.+)$/i);
          if (ineqMatch) {
            s0 = ineqMatch[1] ?? '';
            s1 = ineqMatch[2] ?? '';
          } else if (norm.includes(',')) {
            const parts = norm.split(',');
            if (parts.length === 2) {
              s0 = parts[0] ?? '';
              s1 = parts[1] ?? '';
            }
          }
        } else if (norm.includes(',')) {
          const parts = norm.split(',');
          if (parts.length === 2) {
            s0 = parts[0] ?? '';
            s1 = parts[1] ?? '';
          }
        }
      }
      const p0 = parseRadicalTerm(s0);
      const p1 = parseRadicalTerm(s1);
      if (!p0 || !p1) {
        return { status: 'incorrect', message: '2つの欄に値を入力してください' };
      }
      const [e0, e1] = expected.values;
      if (!radicalEquals(p0.value, e0) || !radicalEquals(p1.value, e1)) {
        return { status: 'incorrect', message: '不正解' };
      }
      if (!p0.isSimplified || !p1.isSimplified) {
        return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
      }
      return { status: 'correct', message: '正解' };
    }

    case 'ratio': {
      let s0 = rawInputs[0] ?? '';
      let s1 = rawInputs[1] ?? '';
      if (!s1.trim() && (s0.includes(':') || s0.includes('：'))) {
        const parts = normalizeRawInput(s0).split(':');
        s0 = parts[0] ?? '';
        s1 = parts[1] ?? '';
      }
      const p0 = parseRadicalTerm(s0);
      const p1 = parseRadicalTerm(s1);
      if (
        !p0 ||
        !p1 ||
        p0.value.rad !== 1 ||
        p1.value.rad !== 1 ||
        p0.value.den !== 1 ||
        p1.value.den !== 1 ||
        p0.value.num <= 0 ||
        p1.value.num <= 0
      ) {
        return { status: 'incorrect', message: '正の整数比を入力してください' };
      }
      const [e0, e1] = expected.values;
      if (p0.value.num * e1 !== p1.value.num * e0) {
        return { status: 'incorrect', message: '不正解' };
      }
      if (gcd(p0.value.num, p1.value.num) > 1 || !p0.isSimplified || !p1.isSimplified) {
        return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
      }
      return { status: 'correct', message: '正解' };
    }

    case 'expression': {
      const input = rawInputs[0] ?? '';
      if (!normalizeRawInput(input)) {
        return { status: 'incorrect', message: '式を入力してください' };
      }
      if (!expressionsEquivalent(input, expected.canonical)) {
        return { status: 'incorrect', message: '不正解' };
      }
      if (expected.form === 'expanded') {
        if (!isCleanExpandedForm(input)) {
          return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
        }
        return { status: 'correct', message: '正解' };
      }
      // Factored form checks
      const info = inspectFactoredForm(input);
      const requiredLinear = expected.minLinearFactors ?? 2;
      if (
        !info.isProduct ||
        info.linearFactorCount < requiredLinear ||
        info.hasUnfactoredCommonFactor
      ) {
        return { status: 'needs_simplification', message: NEEDS_SIMPLIFICATION_MSG };
      }
      return { status: 'correct', message: '正解' };
    }
  }
}
