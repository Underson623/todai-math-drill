import type { DrillModule, Problem, Rng } from '../types';
import {
  formatRadicalLatex,
  intVal,
  makeRadical,
  pick,
  randInt,
} from '../mathUtils';

const SQUARE_FREE_BASE = [2, 3, 5, 6, 7] as const;

function generateSimplify(rng: Rng): Problem {
  const inside = pick(SQUARE_FREE_BASE, rng);
  const out = randInt(2, 9, rng);
  const n = out * out * inside;
  const val = makeRadical(out, inside, 1);

  return {
    signature: `sqrt-rationalize:simplify:${n}`,
    moduleId: 'sqrt-rationalize',
    patternId: 'simplify',
    patternLabel: '根号の簡単化',
    difficulty: 1,
    prompt: `次の式を簡単にせよ。\n$\\sqrt{${n}}$`,
    expected: { kind: 'radical', value: val },
    answerDisplay: `$${formatRadicalLatex(val)}$`,
    keypadMode: 'radical',
    technique: `${n} = ${out}^2 × ${inside} なので ${out} を根号の外に出す`,
  };
}

function generateRationalize(rng: Rng): Problem {
  const rad = pick([2, 3, 5, 6, 7], rng);
  const isCleanMultiple = rng() < 0.72;
  let num: number;
  if (isCleanMultiple) {
    const k = randInt(1, 6, rng);
    num = k * rad;
  } else {
    // Produces a simplified radical fraction, e.g. 3/√2 = 3√2/2
    const candidates = [1, 2, 3, 4, 5, 6, 8, 9].filter((x) => x % rad !== 0);
    num = pick(candidates, rng);
  }
  const val = makeRadical(num, rad, rad);

  return {
    signature: `sqrt-rationalize:rationalize:${num}/${rad}`,
    moduleId: 'sqrt-rationalize',
    patternId: 'rationalize',
    patternLabel: '分母の有理化',
    difficulty: 1,
    prompt: `分母を有理化して簡単にせよ。\n$\\frac{${num}}{\\sqrt{${rad}}}$`,
    expected: { kind: 'radical', value: val },
    answerDisplay: `$${formatRadicalLatex(val)}$`,
    keypadMode: 'radical',
    technique: `分母・分子に √${rad} を掛けて ${num}√${rad}/${rad} とし、約分する`,
  };
}

function generateAddSubMix(rng: Rng): Problem {
  const rad = pick([2, 3, 5], rng);
  const out1 = randInt(2, 6, rng);
  const k2 = randInt(1, 5, rng);
  const out3 = randInt(2, 5, rng);
  const sign2 = pick([-1, 1], rng);
  const sign3 = pick([-1, 1], rng);

  // Avoid degenerate zero coefficient too frequently; ensure non-zero or clean result
  let totalCoeff = out1 + sign2 * k2 + sign3 * out3;
  let adjustedSign3 = sign3;
  if (totalCoeff === 0) {
    adjustedSign3 = -sign3;
    totalCoeff = out1 + sign2 * k2 + adjustedSign3 * out3;
  }

  const n1 = out1 * out1 * rad;
  const num2 = k2 * rad;
  const n3 = out3 * out3 * rad;
  const op2 = sign2 > 0 ? '+' : '-';
  const op3 = adjustedSign3 > 0 ? '+' : '-';
  const val = makeRadical(totalCoeff, rad, 1);

  return {
    signature: `sqrt-rationalize:mix:${rad}:${n1}:${sign2 * num2}:${adjustedSign3 * n3}`,
    moduleId: 'sqrt-rationalize',
    patternId: 'add-sub-mix',
    patternLabel: '平方根の加減混合',
    difficulty: 2,
    prompt: `次を計算せよ。\n$\\sqrt{${n1}} ${op2} \\frac{${num2}}{\\sqrt{${rad}}} ${op3} \\sqrt{${n3}}$`,
    expected: { kind: 'radical', value: val },
    answerDisplay: `$${formatRadicalLatex(val)}$`,
    keypadMode: 'radical',
    technique: `各項を √${rad} に揃える: ${out1}√${rad} ${op2} ${k2}√${rad} ${op3} ${out3}√${rad}`,
  };
}

function generateIntFracPart(rng: Rng): Problem {
  const mode = pick(['int-part', 'shift-square'], rng);
  const a = randInt(2, 7, rng);
  const minN = a * a + 1;
  const maxN = (a + 1) * (a + 1) - 1;
  const n = randInt(minN, maxN, rng);

  if (mode === 'int-part') {
    return {
      signature: `sqrt-rationalize:int-part:${n}`,
      moduleId: 'sqrt-rationalize',
      patternId: 'int-frac-part',
      patternLabel: '整数部分・移項2乗',
      difficulty: 2,
      prompt: `$\\sqrt{${n}}$ の整数部分を求めよ。`,
      expected: { kind: 'radical', value: intVal(a) },
      answerDisplay: `$${a}$`,
      keypadMode: 'numeric',
      technique: `${a}^2 = ${a * a} < ${n} < ${(a + 1) * (a + 1)} = ${a + 1}^2 より整数部分は ${a}`,
    };
  }

  // b = √n - a => (b + a)^2 = n => b^2 + 2ab = n - a^2
  const twoA = 2 * a;
  const extra = pick([0, 1, 2, -1, 3], rng);
  const answer = n - a * a + extra;
  const extraTerm = extra === 0 ? '' : extra > 0 ? ` + ${extra}` : ` - ${Math.abs(extra)}`;

  return {
    signature: `sqrt-rationalize:shift-sq:${n}:${extra}`,
    moduleId: 'sqrt-rationalize',
    patternId: 'int-frac-part',
    patternLabel: '整数部分・移項2乗',
    difficulty: 2,
    prompt: `$\\sqrt{${n}}$ の小数部分を $b$ とするとき、\n$b^2 + ${twoA}b${extraTerm}$ の値を求めよ。`,
    expected: { kind: 'radical', value: intVal(answer) },
    answerDisplay: `$${answer}$`,
    keypadMode: 'numeric',
    technique: `b = √${n} - ${a} を移項して (b + ${a})^2 = ${n} とすると b^2 + ${twoA}b = ${n - a * a}`,
  };
}

export const sqrtRationalizeModule: DrillModule = {
  id: 'sqrt-rationalize',
  phase: 'phase0',
  title: '平方根・有理化',
  shortTitle: '平方根',
  description: '根号の簡単化、有理化、加減混合、整数部分と移項2乗',
  priority: true,
  patterns: [
    {
      id: 'simplify',
      label: '根号の簡単化',
      difficulty: 1,
      generate: generateSimplify,
    },
    {
      id: 'rationalize',
      label: '分母の有理化',
      difficulty: 1,
      generate: generateRationalize,
    },
    {
      id: 'add-sub-mix',
      label: '平方根の加減混合',
      difficulty: 2,
      generate: generateAddSubMix,
    },
    {
      id: 'int-frac-part',
      label: '整数部分・移項2乗',
      difficulty: 2,
      generate: generateIntFracPart,
    },
  ],
};
