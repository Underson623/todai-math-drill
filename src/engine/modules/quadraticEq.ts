import type { DrillModule, Problem, Rng } from '../types';
import {
  formatQuadraticLatex,
  formatRadicalLatex,
  fracVal,
  gcd,
  intVal,
  makeRadical,
  pick,
  pickNonZero,
  randInt,
} from '../mathUtils';

const SIGN_TRAP_ROOT_PAIRS: readonly [number, number][] = [
  [-6, 1],
  [-3, -2],
  [-1, 6],
  [2, 3],
  [-6, 2],
  [-4, -3],
  [-2, 6],
  [3, 4],
  [-5, 2],
  [-2, 5],
  [-5, 3],
  [-3, 5],
  [-4, 1],
  [-1, 4],
  [-8, 2],
  [-2, 8],
  [-6, 3],
  [-3, 6],
];

function formatFactorPlain(root: number): string {
  if (root === 0) return 'x';
  return root > 0 ? `(x - ${root})` : `(x + ${Math.abs(root)})`;
}

function generateFactorRoots(rng: Rng): Problem {
  const roll = rng();

  if (roll < 0.2) {
    const nonZero = pickNonZero(-9, 9, rng);
    const [lo, hi] = nonZero < 0 ? [nonZero, 0] : [0, nonZero];
    const b = -nonZero;
    const eq = formatQuadraticLatex(1, b, 0);
    return {
      signature: `quadratic-eq:factor:zero:${lo}:${hi}`,
      moduleId: 'quadratic-eq',
      patternId: 'factor-roots',
      patternLabel: '因数分解型の2解',
      difficulty: 1,
      prompt: `2次方程式を解け。\n$${eq} = 0$`,
      expected: { kind: 'two-roots', values: [intVal(lo), intVal(hi)] },
      answerDisplay: `$x = ${lo},\\ ${hi}$`,
      slotLabels: ['解1', '解2'],
      slotSeparator: ',',
      inputHint: '順不同（括弧内の符号を反転）',
      keypadMode: 'roots',
      technique: `x${formatFactorPlain(nonZero)} = 0 より x = 0 と符号を反転した ${nonZero}（検算: 和 ${nonZero}、積 0）`,
    };
  }

  let r1: number;
  let r2: number;
  if (rng() < 0.4) {
    [r1, r2] = pick(SIGN_TRAP_ROOT_PAIRS, rng);
  } else {
    r1 = pickNonZero(-8, 8, rng);
    r2 = pickNonZero(-8, 8, rng);
    while (r2 === r1) {
      r2 = pickNonZero(-8, 8, rng);
    }
  }

  const moveConst = roll >= 0.8 && r1 + r2 !== 0;
  const [lo, hi] = r1 < r2 ? [r1, r2] : [r2, r1];
  // (x - lo)(x - hi) = x^2 - (lo+hi)x + lo*hi = 0
  const sum = lo + hi;
  const b = -sum;
  const c = lo * hi;
  const factored = `${formatFactorPlain(lo)}${formatFactorPlain(hi)}`;

  if (moveConst) {
    const lhs = formatQuadraticLatex(1, b, 0);
    const rhs = -c;
    return {
      signature: `quadratic-eq:factor:move:${lo}:${hi}`,
      moduleId: 'quadratic-eq',
      patternId: 'factor-roots',
      patternLabel: '因数分解型の2解',
      difficulty: 2,
      prompt: `2次方程式を解け。\n$${lhs} = ${rhs}$`,
      expected: { kind: 'two-roots', values: [intVal(lo), intVal(hi)] },
      answerDisplay: `$x = ${lo},\\ ${hi}$`,
      slotLabels: ['解1', '解2'],
      slotSeparator: ',',
      inputHint: '順不同（括弧内の符号を反転）',
      keypadMode: 'roots',
      technique: `移項し ${factored} = 0。符号を反転し x = ${lo}, ${hi}（検算: 和 ${sum}、積 ${c}）`,
    };
  }

  const eq = formatQuadraticLatex(1, b, c);
  return {
    signature: `quadratic-eq:factor:${lo}:${hi}`,
    moduleId: 'quadratic-eq',
    patternId: 'factor-roots',
    patternLabel: '因数分解型の2解',
    difficulty: 1,
    prompt: `2次方程式を解け。\n$${eq} = 0$`,
    expected: { kind: 'two-roots', values: [intVal(lo), intVal(hi)] },
    answerDisplay: `$x = ${lo},\\ ${hi}$`,
    slotLabels: ['解1', '解2'],
    slotSeparator: ',',
    inputHint: '順不同（括弧内の符号を反転）',
    keypadMode: 'roots',
    technique: `${factored} = 0 から符号を反転し x = ${lo}, ${hi}（検算: 和 ${sum}、積 ${c}）`,
  };
}

function generateSqrtRoots(rng: Rng): Problem {
  const variant = pick(['perfect', 'radical', 'scaled', 'shift-scale', 'fraction'] as const, rng);

  if (variant === 'perfect') {
    const k = randInt(2, 10, rng);
    const val = intVal(k);
    const negVal = intVal(-k);
    return {
      signature: `quadratic-eq:sqrt-perfect:${k}`,
      moduleId: 'quadratic-eq',
      patternId: 'sqrt-roots',
      patternLabel: '平方根型',
      difficulty: 1,
      prompt: `2次方程式を解け。\n$x^2 - ${k * k} = 0$`,
      expected: { kind: 'two-roots', values: [val, negVal] },
      answerDisplay: `$x = \\pm ${k}$`,
      inputHint: '± を忘れずに（± またはコンマ区切り）',
      keypadMode: 'roots',
      technique: `移項し x^2 = ${k * k}。2乗を外すときは ± を付け x = ±${k}`,
    };
  }

  if (variant === 'fraction') {
    const pairs: [number, number][] = [];
    for (let den = 2; den <= 5; den += 1) {
      for (let num = 1; num <= 7; num += 1) {
        if (gcd(num, den) === 1) pairs.push([num, den]);
      }
    }
    const [num, den] = pick(pairs, rng);
    const pos = fracVal(num, den);
    const neg = fracVal(-num, den);
    const shifted = rng() < 0.5;
    const eq = shifted
      ? `${den * den}x^2 - ${num * num} = 0`
      : `${den * den}x^2 = ${num * num}`;
    return {
      signature: `quadratic-eq:sqrt-frac:${den}:${num}:${shifted ? 's' : 'd'}`,
      moduleId: 'quadratic-eq',
      patternId: 'sqrt-roots',
      patternLabel: '平方根型',
      difficulty: 2,
      prompt: `2次方程式を解け。\n$${eq}$`,
      expected: { kind: 'two-roots', values: [pos, neg] },
      answerDisplay: `$x = \\pm ${formatRadicalLatex(pos)}$`,
      inputHint: '± を忘れずに（± またはコンマ区切り）',
      keypadMode: 'roots',
      technique: `${shifted ? '移項して' : '両辺を'} ${den * den} で割り x^2 = ${num * num}/${den * den}。2乗を外し ±${num}/${den}`,
    };
  }

  if (variant === 'shift-scale') {
    const mult = pick([2, 3, 4, 5], rng);
    const isPerfect = rng() < 0.45;
    if (isPerfect) {
      const k = randInt(2, 7, rng);
      const rhs = k * k;
      return {
        signature: `quadratic-eq:sqrt-ss-p:${mult}:${k}`,
        moduleId: 'quadratic-eq',
        patternId: 'sqrt-roots',
        patternLabel: '平方根型',
        difficulty: 2,
        prompt: `2次方程式を解け。\n$${mult}x^2 - ${mult * rhs} = 0$`,
        expected: { kind: 'two-roots', values: [intVal(k), intVal(-k)] },
        answerDisplay: `$x = \\pm ${k}$`,
        inputHint: '± を忘れずに（± またはコンマ区切り）',
        keypadMode: 'roots',
        technique: `移項し ${mult} で割ると x^2 = ${rhs}。2乗を外し ± を付けて ±${k}`,
      };
    }
    const rad = pick([2, 3, 5, 6], rng);
    const out = randInt(1, 3, rng);
    const rhs = out * out * rad;
    const pos = makeRadical(out, rad, 1);
    const neg = makeRadical(-out, rad, 1);
    const radPlain = out === 1 ? `√${rad}` : `${out}√${rad}`;
    return {
      signature: `quadratic-eq:sqrt-ss-r:${mult}:${rhs}`,
      moduleId: 'quadratic-eq',
      patternId: 'sqrt-roots',
      patternLabel: '平方根型',
      difficulty: 2,
      prompt: `2次方程式を解け。\n$${mult}x^2 - ${mult * rhs} = 0$`,
      expected: { kind: 'two-roots', values: [pos, neg] },
      answerDisplay: `$x = \\pm ${formatRadicalLatex(pos)}$`,
      inputHint: '± を忘れずに（± またはコンマ区切り）',
      keypadMode: 'roots',
      technique:
        out > 1
          ? `移項し ${mult} で割ると x^2 = ${rhs}。±√${rhs} の根号を簡単化して ±${radPlain}`
          : `移項し ${mult} で割ると x^2 = ${rhs}。2乗を外し ± を付けて ±${radPlain}`,
    };
  }

  const rad = pick([2, 3, 5, 6, 7], rng);
  const out = randInt(1, 4, rng);
  const rhs = out * out * rad;
  const pos = makeRadical(out, rad, 1);
  const neg = makeRadical(-out, rad, 1);
  const radPlain = out === 1 ? `√${rad}` : `${out}√${rad}`;

  if (variant === 'scaled') {
    const mult = pick([2, 3, 4], rng);
    return {
      signature: `quadratic-eq:sqrt-scaled:${mult}:${rhs}`,
      moduleId: 'quadratic-eq',
      patternId: 'sqrt-roots',
      patternLabel: '平方根型',
      difficulty: 1,
      prompt: `2次方程式を解け。\n$${mult}x^2 = ${mult * rhs}$`,
      expected: { kind: 'two-roots', values: [pos, neg] },
      answerDisplay: `$x = \\pm ${formatRadicalLatex(pos)}$`,
      inputHint: '± を忘れずに（± またはコンマ区切り）',
      keypadMode: 'roots',
      technique:
        out > 1
          ? `両辺を ${mult} で割り x^2 = ${rhs}。±√${rhs} を簡単化して ±${radPlain}`
          : `両辺を ${mult} で割り x^2 = ${rhs}。2乗を外し ± を付けて ±${radPlain}`,
    };
  }

  return {
    signature: `quadratic-eq:sqrt-rad:${rhs}`,
    moduleId: 'quadratic-eq',
    patternId: 'sqrt-roots',
    patternLabel: '平方根型',
    difficulty: 1,
    prompt: `2次方程式を解け。\n$x^2 = ${rhs}$`,
    expected: { kind: 'two-roots', values: [pos, neg] },
    answerDisplay: `$x = \\pm ${formatRadicalLatex(pos)}$`,
    inputHint: '± を忘れずに（± またはコンマ区切り）',
    keypadMode: 'roots',
    technique:
      out > 1
        ? `2乗を外し x = ±√${rhs}。${rhs} = ${out}^2×${rad} より簡単化して ±${radPlain}`
        : `2乗を外すときは ± を付け x = ±${radPlain}（根号はそのまま）`,
  };
}

function generateCoeffRestore(rng: Rng): Problem {
  const p = pickNonZero(-7, 7, rng);
  let q = pickNonZero(-7, 7, rng);
  while (q === p) {
    q = pickNonZero(-7, 7, rng);
  }
  const [lo, hi] = p < q ? [p, q] : [q, p];
  // (x - lo)(x - hi) = x^2 + ax + b => a = -(lo + hi), b = lo * hi
  const a = -(lo + hi);
  const b = lo * hi;

  return {
    signature: `quadratic-eq:restore:${lo}:${hi}`,
    moduleId: 'quadratic-eq',
    patternId: 'coeff-restore',
    patternLabel: '解からの係数復元',
    difficulty: 2,
    prompt: `$x^2 + ax + b = 0$ の 2 解が $${lo},\\ ${hi}$ のとき、\n$a, b$ の値を求めよ。`,
    expected: { kind: 'pair', values: [intVal(a), intVal(b)] },
    answerDisplay: `$a = ${a},\\ b = ${b}$`,
    slotLabels: ['a', 'b'],
    slotSeparator: ',',
    inputHint: '解と係数の関係で a, b を入力',
    keypadMode: 'numeric',
    technique: `a = -(解の和) = -(${lo} + ${hi < 0 ? `(${hi})` : hi}) = ${a}、b = 解の積 = ${b}`,
  };
}

function generateDiscriminant(rng: Rng): Problem {
  const a = randInt(1, 4, rng);
  const b = pickNonZero(-9, 9, rng);
  const c = pickNonZero(-8, 8, rng);
  const d = b * b - 4 * a * c;
  const eq = formatQuadraticLatex(a, b, c);

  return {
    signature: `quadratic-eq:disc:${a}:${b}:${c}`,
    moduleId: 'quadratic-eq',
    patternId: 'discriminant',
    patternLabel: '判別式 D の暗算',
    difficulty: 2,
    prompt: `2次方程式 $${eq} = 0$ の\n判別式 $D = b^2 - 4ac$ の値を求めよ。`,
    expected: { kind: 'radical', value: intVal(d) },
    answerDisplay: `$D = ${d}$`,
    keypadMode: 'numeric',
    technique: `D = (${b})^2 - 4(${a})(${c}) = ${b * b} - (${4 * a * c}) = ${d}`,
  };
}

export const quadraticEqModule: DrillModule = {
  id: 'quadratic-eq',
  phase: 'phase0',
  title: '2次方程式',
  shortTitle: '2次方程式',
  description: '因数分解型、平方根型、解からの係数復元、判別式 D',
  priority: true,
  patterns: [
    {
      id: 'factor-roots',
      label: '因数分解型の2解',
      difficulty: 1,
      generate: generateFactorRoots,
    },
    {
      id: 'sqrt-roots',
      label: '平方根型',
      difficulty: 1,
      generate: generateSqrtRoots,
    },
    {
      id: 'coeff-restore',
      label: '解からの係数復元',
      difficulty: 2,
      generate: generateCoeffRestore,
    },
    {
      id: 'discriminant',
      label: '判別式 D の暗算',
      difficulty: 2,
      generate: generateDiscriminant,
    },
  ],
};
