import type { DrillModule, Problem, Rng } from '../types';
import {
  formatQuadraticLatex,
  intVal,
  pick,
  pickNonZero,
  randInt,
} from '../mathUtils';

function linearFactorLatex(a: number, variable = 'x'): string {
  const sign = a >= 0 ? '+' : '-';
  return `(${variable} ${sign} ${Math.abs(a)})`;
}

function generateExpandFormula(rng: Rng): Problem {
  const variant = pick(['diff-sq', 'square', 'product'], rng);

  if (variant === 'diff-sq') {
    const a = randInt(2, 9, rng);
    const useY = rng() < 0.3;
    if (useY) {
      const canonical = `x^2-${a * a}y^2`;
      return {
        signature: `expand-factor:expand-diff-y:${a}`,
        moduleId: 'expand-factor',
        patternId: 'expand-formula',
        patternLabel: '乗法公式の展開',
        difficulty: 1,
        prompt: `次の式を展開せよ。\n$(x + ${a}y)(x - ${a}y)$`,
        expected: { kind: 'expression', canonical, form: 'expanded' },
        answerDisplay: `$x^2 - ${a * a}y^2$`,
        keypadMode: 'expression',
        expressionVars: ['x', 'y'],
        technique: `(a + b)(a - b) = a^2 - b^2 で x^2 - (${a}y)^2 = x^2 - ${a * a}y^2`,
      };
    }
    const canonical = `x^2-${a * a}`;
    return {
      signature: `expand-factor:expand-diff:${a}`,
      moduleId: 'expand-factor',
      patternId: 'expand-formula',
      patternLabel: '乗法公式の展開',
      difficulty: 1,
      prompt: `次の式を展開せよ。\n$(x + ${a})(x - ${a})$`,
      expected: { kind: 'expression', canonical, form: 'expanded' },
      answerDisplay: `$x^2 - ${a * a}$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `和と差の積 (x + a)(x - a) = x^2 - a^2 より x^2 - ${a * a}`,
    };
  }

  if (variant === 'square') {
    const a = pickNonZero(-8, 8, rng);
    const b = 2 * a;
    const c = a * a;
    const expanded = formatQuadraticLatex(1, b, c);
    const canonical = expanded.replace(/\s+/g, '');
    return {
      signature: `expand-factor:expand-sq:${a}`,
      moduleId: 'expand-factor',
      patternId: 'expand-formula',
      patternLabel: '乗法公式の展開',
      difficulty: 1,
      prompt: `次の式を展開せよ。\n$${linearFactorLatex(a)}^2$`,
      expected: { kind: 'expression', canonical, form: 'expanded' },
      answerDisplay: `$${expanded}$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `(x + a)^2 = x^2 + 2ax + a^2 で 2a = ${b}、a^2 = ${c}`,
    };
  }

  let a = pickNonZero(-7, 7, rng);
  let b = pickNonZero(-7, 7, rng);
  while (b === a || b === -a) {
    b = pickNonZero(-7, 7, rng);
  }
  const sum = a + b;
  const prod = a * b;
  const expanded = formatQuadraticLatex(1, sum, prod);
  const canonical = expanded.replace(/\s+/g, '');

  return {
    signature: `expand-factor:expand-prod:${Math.min(a, b)}:${Math.max(a, b)}`,
    moduleId: 'expand-factor',
    patternId: 'expand-formula',
    patternLabel: '乗法公式の展開',
    difficulty: 1,
    prompt: `次の式を展開せよ。\n$${linearFactorLatex(a)}${linearFactorLatex(b)}$`,
    expected: { kind: 'expression', canonical, form: 'expanded' },
    answerDisplay: `$${expanded}$`,
    keypadMode: 'expression',
    expressionVars: ['x'],
    technique: `足して ${sum}、掛けて ${prod} なので ${expanded}`,
  };
}

function generateFactorBasic(rng: Rng): Problem {
  const variant = pick(['diff-sq', 'square', 'product'], rng);

  if (variant === 'diff-sq') {
    const a = randInt(2, 11, rng);
    return {
      signature: `expand-factor:factor-diff:${a}`,
      moduleId: 'expand-factor',
      patternId: 'factor-basic',
      patternLabel: '乗法公式の因数分解',
      difficulty: 1,
      prompt: `次の式を因数分解せよ。\n$x^2 - ${a * a}$`,
      expected: {
        kind: 'expression',
        canonical: `(x+${a})(x-${a})`,
        form: 'factored',
        minLinearFactors: 2,
      },
      answerDisplay: `$(x + ${a})(x - ${a})$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `2乗の差 x^2 - ${a}^2 = (x + ${a})(x - ${a})`,
    };
  }

  if (variant === 'square') {
    const a = pickNonZero(-8, 8, rng);
    const expr = formatQuadraticLatex(1, 2 * a, a * a);
    const ansLatex = `${linearFactorLatex(a)}^2`;
    return {
      signature: `expand-factor:factor-sq:${a}`,
      moduleId: 'expand-factor',
      patternId: 'factor-basic',
      patternLabel: '乗法公式の因数分解',
      difficulty: 1,
      prompt: `次の式を因数分解せよ。\n$${expr}$`,
      expected: {
        kind: 'expression',
        canonical: ansLatex.replace(/\s+/g, ''),
        form: 'factored',
        minLinearFactors: 2,
      },
      answerDisplay: `$${ansLatex}$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `定数項 ${a * a} = (${a})^2、xの係数 = 2×(${a}) より完全平方`,
    };
  }

  const a = pickNonZero(-7, 7, rng);
  let b = pickNonZero(-7, 7, rng);
  while (b === a || b === -a) {
    b = pickNonZero(-7, 7, rng);
  }
  const [p, q] = a < b ? [a, b] : [b, a];
  const expr = formatQuadraticLatex(1, p + q, p * q);
  const ansLatex = `${linearFactorLatex(p)}${linearFactorLatex(q)}`;

  return {
    signature: `expand-factor:factor-prod:${p}:${q}`,
    moduleId: 'expand-factor',
    patternId: 'factor-basic',
    patternLabel: '乗法公式の因数分解',
    difficulty: 1,
    prompt: `次の式を因数分解せよ。\n$${expr}$`,
    expected: {
      kind: 'expression',
      canonical: ansLatex.replace(/\s+/g, ''),
      form: 'factored',
      minLinearFactors: 2,
    },
    answerDisplay: `$${ansLatex}$`,
    keypadMode: 'expression',
    expressionVars: ['x'],
    technique: `掛けて ${p * q}、足して ${p + q} になる2数は ${p} と ${q}`,
  };
}

function generateFactorCommon(rng: Rng): Problem {
  const k = pick([2, 3, 4, 5], rng);
  const variant = pick(['diff-sq', 'square', 'product'], rng);

  if (variant === 'diff-sq') {
    const a = randInt(2, 6, rng);
    const expr = formatQuadraticLatex(k, 0, -k * a * a);
    return {
      signature: `expand-factor:common-diff:${k}:${a}`,
      moduleId: 'expand-factor',
      patternId: 'factor-common',
      patternLabel: '共通因数くくり出し',
      difficulty: 2,
      prompt: `次の式を因数分解せよ。\n$${expr}$`,
      expected: {
        kind: 'expression',
        canonical: `${k}(x+${a})(x-${a})`,
        form: 'factored',
        minLinearFactors: 2,
      },
      answerDisplay: `$${k}(x + ${a})(x - ${a})$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `まず共通因数 ${k} をくくり ${k}(x^2 - ${a * a}) とし、2乗の差で分解`,
    };
  }

  if (variant === 'square') {
    const a = pickNonZero(-5, 5, rng);
    const expr = formatQuadraticLatex(k, 2 * k * a, k * a * a);
    const ansLatex = `${k}${linearFactorLatex(a)}^2`;
    return {
      signature: `expand-factor:common-sq:${k}:${a}`,
      moduleId: 'expand-factor',
      patternId: 'factor-common',
      patternLabel: '共通因数くくり出し',
      difficulty: 2,
      prompt: `次の式を因数分解せよ。\n$${expr}$`,
      expected: {
        kind: 'expression',
        canonical: ansLatex.replace(/\s+/g, ''),
        form: 'factored',
        minLinearFactors: 2,
      },
      answerDisplay: `$${ansLatex}$`,
      keypadMode: 'expression',
      expressionVars: ['x'],
      technique: `まず ${k} でくくり ${k}(${formatQuadraticLatex(1, 2 * a, a * a)}) として完全平方`,
    };
  }

  const a = pickNonZero(-5, 5, rng);
  let b = pickNonZero(-5, 5, rng);
  while (b === a || b === -a) {
    b = pickNonZero(-5, 5, rng);
  }
  const [p, q] = a < b ? [a, b] : [b, a];
  const expr = formatQuadraticLatex(k, k * (p + q), k * p * q);
  const ansLatex = `${k}${linearFactorLatex(p)}${linearFactorLatex(q)}`;
  return {
    signature: `expand-factor:common-prod:${k}:${p}:${q}`,
    moduleId: 'expand-factor',
    patternId: 'factor-common',
    patternLabel: '共通因数くくり出し',
    difficulty: 2,
    prompt: `次の式を因数分解せよ。\n$${expr}$`,
    expected: {
      kind: 'expression',
      canonical: ansLatex.replace(/\s+/g, ''),
      form: 'factored',
      minLinearFactors: 2,
    },
    answerDisplay: `$${ansLatex}$`,
    keypadMode: 'expression',
    expressionVars: ['x'],
    technique: `共通因数 ${k} をくくった後、掛けて ${p * q}・足して ${p + q} で分解`,
  };
}

function generateSymmetricVal(rng: Rng): Problem {
  // Choose real x, y implicitly by ensuring s^2 - 4p >= 0
  const s = pickNonZero(-9, 9, rng);
  const maxP = Math.floor((s * s) / 4);
  const minP = -8;
  const p = pickNonZero(minP, Math.min(maxP, 12), rng);
  const target = pick(['sum-sq', 'diff-sq'], rng);

  if (target === 'sum-sq') {
    const ans = s * s - 2 * p;
    return {
      signature: `expand-factor:sym-sumsq:${s}:${p}`,
      moduleId: 'expand-factor',
      patternId: 'symmetric-val',
      patternLabel: '対称式の値',
      difficulty: 2,
      prompt: `$x + y = ${s},\\ xy = ${p}$ のとき、\n$x^2 + y^2$ の値を求めよ。`,
      expected: { kind: 'radical', value: intVal(ans) },
      answerDisplay: `$${ans}$`,
      keypadMode: 'numeric',
      technique: `x^2 + y^2 = (x + y)^2 - 2xy = (${s})^2 - 2(${p}) = ${ans}`,
    };
  }

  const ans = s * s - 4 * p;
  return {
    signature: `expand-factor:sym-diffsq:${s}:${p}`,
    moduleId: 'expand-factor',
    patternId: 'symmetric-val',
    patternLabel: '対称式の値',
    difficulty: 2,
    prompt: `$x + y = ${s},\\ xy = ${p}$ のとき、\n$(x - y)^2$ の値を求めよ。`,
    expected: { kind: 'radical', value: intVal(ans) },
    answerDisplay: `$${ans}$`,
    keypadMode: 'numeric',
    technique: `(x - y)^2 = (x + y)^2 - 4xy = (${s})^2 - 4(${p}) = ${ans}`,
  };
}

export const expandFactorModule: DrillModule = {
  id: 'expand-factor',
  phase: 'phase0',
  title: '展開・因数分解',
  shortTitle: '展開・因数分解',
  description: '乗法公式、共通因数くくり出し、対称式の値',
  priority: false,
  patterns: [
    {
      id: 'expand-formula',
      label: '乗法公式の展開',
      difficulty: 1,
      generate: generateExpandFormula,
    },
    {
      id: 'factor-basic',
      label: '乗法公式の因数分解',
      difficulty: 1,
      generate: generateFactorBasic,
    },
    {
      id: 'factor-common',
      label: '共通因数くくり出し',
      difficulty: 2,
      generate: generateFactorCommon,
    },
    {
      id: 'symmetric-val',
      label: '対称式の値',
      difficulty: 2,
      generate: generateSymmetricVal,
    },
  ],
};
