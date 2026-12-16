import type { DrillModule, Problem, Rng } from '../types';
import {
  formatQuadraticLatex,
  formatRadicalLatex,
  intVal,
  makeRadical,
  pick,
  pickNonZero,
  randInt,
} from '../mathUtils';

function generateFactorRoots(rng: Rng): Problem {
  const r1 = randInt(-8, 8, rng);
  let r2 = randInt(-8, 8, rng);
  while (r2 === r1) {
    r2 = randInt(-8, 8, rng);
  }
  const [lo, hi] = r1 < r2 ? [r1, r2] : [r2, r1];
  // (x - lo)(x - hi) = x^2 - (lo+hi)x + lo*hi = 0
  const b = -(lo + hi);
  const c = lo * hi;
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
    inputHint: '順不同で正解',
    keypadMode: 'roots',
    technique: `足して ${b}、掛けて ${c} の因数から符号を反転して x = ${lo}, ${hi}`,
  };
}

function generateSqrtRoots(rng: Rng): Problem {
  const variant = pick(['perfect', 'radical', 'scaled'], rng);

  if (variant === 'perfect') {
    const k = randInt(2, 9, rng);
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
      inputHint: '± またはコンマ区切りで入力',
      keypadMode: 'roots',
      technique: `x^2 = ${k * k} より x = ±${k}（マイナス解の忘れに注意）`,
    };
  }

  const rad = pick([2, 3, 5, 6, 7], rng);
  const out = randInt(1, 4, rng);
  const rhs = out * out * rad;
  const pos = makeRadical(out, rad, 1);
  const neg = makeRadical(-out, rad, 1);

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
      inputHint: '± またはコンマ区切りで入力',
      keypadMode: 'roots',
      technique: `両辺を ${mult} で割り x^2 = ${rhs}、根号を簡単化して x = ±${out === 1 ? '' : out}√${rad}`,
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
    inputHint: '± またはコンマ区切りで入力',
    keypadMode: 'roots',
    technique: `x = ±√${rhs} を簡単化して ±${out === 1 ? '' : out}√${rad}`,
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
    technique: `a = -(解の和) = -(${lo} + ${hi}) = ${a}、b = 解の積 = ${b}`,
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
