import type { DrillModule, Problem, Rng } from '../types';
import {
  formatLinearLatex,
  formatQuadraticLatex,
  formatRadicalLatex,
  formatRadicalPlain,
  fracVal,
  intVal,
  pick,
  pickNonZero,
  radicalToNumber,
  randInt,
} from '../mathUtils';

function generateLineTwoPoints(rng: Rng): Problem {
  const a = pickNonZero(-4, 4, rng);
  const b = randInt(-6, 6, rng);
  const x1 = randInt(-4, 3, rng);
  const dx = randInt(1, 4, rng);
  const x2 = x1 + dx;
  const y1 = a * x1 + b;
  const y2 = a * x2 + b;

  return {
    signature: `functions-quick:line:${a}:${b}:${x1}:${x2}`,
    moduleId: 'functions-quick',
    patternId: 'line-two-points',
    patternLabel: '2点を通る直線の傾き・切片',
    difficulty: 1,
    prompt: `2点 $(${x1},\\ ${y1}),\\ (${x2},\\ ${y2})$ を通る直線\n$y = ax + b$ の $a, b$ を求めよ。`,
    expected: { kind: 'pair', values: [intVal(a), intVal(b)] },
    answerDisplay: `$a = ${a},\\ b = ${b}$`,
    slotLabels: ['傾き a', '切片 b'],
    slotSeparator: ',',
    inputHint: '傾き a と切片 b を入力',
    keypadMode: 'numeric',
    technique: `傾き a = (${y2} - (${y1})) / (${x2} - (${x1})) = ${a}、点を代入して b = ${b}`,
  };
}

function generateQuadRange(rng: Rng): Problem {
  const useHalf = rng() < 0.25;
  const aNum = useHalf ? pick([-1, 1], rng) : pick([-3, -2, -1, 1, 2, 3], rng);
  const aDen = useHalf ? 2 : 1;
  const isNeg = aNum < 0;
  const crossesZero = rng() < 0.65;
  let p: number;
  let q: number;

  if (crossesZero) {
    p = -randInt(1, 4, rng);
    q = randInt(1, 4, rng);
    if (Math.abs(p) === Math.abs(q)) {
      q = q < 4 ? q + 1 : q - 1;
    }
  } else if (rng() < 0.5) {
    p = randInt(1, 3, rng);
    q = p + randInt(1, 3, rng);
  } else {
    q = -randInt(1, 3, rng);
    p = q - randInt(1, 3, rng);
  }

  const yp = fracVal(aNum * p * p, aDen);
  const yq = fracVal(aNum * q * q, aDen);
  const candidates = [yp, yq];
  if (p <= 0 && 0 <= q) {
    candidates.push(intVal(0));
  }
  candidates.sort((u, v) => radicalToNumber(u) - radicalToNumber(v));
  const yMin = candidates[0]!;
  const yMax = candidates[candidates.length - 1]!;

  const aLatex =
    aDen === 1
      ? aNum === 1
        ? ''
        : aNum === -1
          ? '-'
          : `${aNum}`
      : isNeg
        ? `-\\frac{${Math.abs(aNum)}}{${aDen}}`
        : `\\frac{${aNum}}{${aDen}}`;

  const ypStr = formatRadicalPlain(yp);
  const yqStr = formatRadicalPlain(yq);
  const minStr = formatRadicalPlain(yMin);
  const maxStr = formatRadicalPlain(yMax);
  const sigCoeff = aDen === 1 ? `${aNum}` : `${aNum}/${aDen}`;

  const technique = crossesZero
    ? isNeg
      ? `a < 0 で上下反転、x = 0 を含むため最大値は 0。端点 ${ypStr}, ${yqStr} と比べ ${minStr} ≦ y ≦ ${maxStr}`
      : `a > 0 で下に凸、x = 0 を含むため最小値は 0。端点 ${ypStr}, ${yqStr} と比べ ${minStr} ≦ y ≦ ${maxStr}`
    : isNeg
      ? `a < 0（上下反転）、x = 0 を含まないため端点 ${ypStr}, ${yqStr} を並べ ${minStr} ≦ y ≦ ${maxStr}`
      : `a > 0、x = 0 を含まないため端点 ${ypStr}, ${yqStr} を小さい順に並べ ${minStr} ≦ y ≦ ${maxStr}`;

  return {
    signature: `functions-quick:range:${sigCoeff}:${p}:${q}`,
    moduleId: 'functions-quick',
    patternId: 'quad-range',
    patternLabel: '2次関数の変域',
    difficulty: 2,
    prompt: `$y = ${aLatex}x^2$ で $${p} \\leqq x \\leqq ${q}$ のとき、\n$y$ の変域を求めよ。`,
    expected: { kind: 'range', values: [yMin, yMax] },
    answerDisplay: `$${formatRadicalLatex(yMin)} \\leqq y \\leqq ${formatRadicalLatex(yMax)}$`,
    slotLabels: ['最小値', '最大値'],
    slotSeparator: '≦ y ≦',
    inputHint: 'x = 0 を含むかと a の符号を確認',
    keypadMode: 'numeric',
    technique,
  };
}

function generateQuadRoc(rng: Rng): Problem {
  const useHalf = rng() < 0.25;
  let aNum: number;
  let aDen: number;
  let p: number;
  let q: number;

  if (useHalf) {
    aNum = pick([-1, 1, 3, -3], rng);
    aDen = 2;
    p = randInt(-5, 3, rng);
    q = p + randInt(1, 5, rng);
  } else {
    aNum = pick([-3, -2, -1, 1, 2, 3], rng);
    aDen = 1;
    p = randInt(-5, 3, rng);
    q = p + randInt(1, 5, rng);
  }

  const roc = fracVal(aNum * (p + q), aDen);
  const aLatex =
    aDen === 1
      ? aNum === 1
        ? ''
        : aNum === -1
          ? '-'
          : `${aNum}`
      : aNum < 0
        ? `-\\frac{${Math.abs(aNum)}}{${aDen}}`
        : `\\frac{${aNum}}{${aDen}}`;

  return {
    signature: `functions-quick:roc:${aNum}/${aDen}:${p}:${q}`,
    moduleId: 'functions-quick',
    patternId: 'quad-roc',
    patternLabel: '2次関数の変化の割合',
    difficulty: 1,
    prompt: `$y = ${aLatex}x^2$ で $x$ が $${p}$ から $${q}$ まで\n増加するときの変化の割合を求めよ。`,
    expected: { kind: 'radical', value: roc },
    answerDisplay: `$${formatRadicalLatex(roc)}$`,
    keypadMode: 'numeric',
    technique: `公式 a(p + q) = (${aDen === 1 ? aNum : `${aNum}/${aDen}`}) × (${p} + ${q < 0 ? `(${q})` : q}) で即答`,
  };
}

function generateParabolaLineIntersect(rng: Rng): Problem {
  const a = pick([1, 2, -1], rng);
  let p = pickNonZero(-5, 4, rng);
  let q = pickNonZero(-4, 5, rng);
  while (q === p || p + q === 0) {
    p = pickNonZero(-5, 4, rng);
    q = pickNonZero(-4, 5, rng);
  }
  const [lo, hi] = p < q ? [p, q] : [q, p];
  // ax^2 = m x + n => ax^2 - mx - n = 0 => m = a(lo+hi), n = -a*lo*hi
  const m = a * (lo + hi);
  const n = -a * lo * hi;
  const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
  const lineStr = formatLinearLatex(m, n);

  return {
    signature: `functions-quick:intersect:${a}:${lo}:${hi}`,
    moduleId: 'functions-quick',
    patternId: 'parabola-line-intersect',
    patternLabel: '放物線と直線の交点',
    difficulty: 2,
    prompt: `放物線 $y = ${aStr}x^2$ と直線 $y = ${lineStr}$ の\n交点の $x$ 座標をすべて求めよ。`,
    expected: { kind: 'two-roots', values: [intVal(lo), intVal(hi)] },
    answerDisplay: `$x = ${lo},\\ ${hi}$`,
    slotLabels: ['x座標1', 'x座標2'],
    slotSeparator: ',',
    inputHint: '順不同で正解',
    keypadMode: 'roots',
    technique: `交点は ${aStr}x^2 = ${lineStr} の解。整理した ${formatQuadraticLatex(1, -(lo + hi), lo * hi)} = 0 を解く`,
  };
}

export const functionsQuickModule: DrillModule = {
  id: 'functions-quick',
  phase: 'phase0',
  title: '1次・2次関数の即答',
  shortTitle: '関数即答',
  description: '直線の傾き切片、2次関数の変域、変化の割合、放物線と直線の交点',
  priority: true,
  patterns: [
    {
      id: 'line-two-points',
      label: '2点を通る直線の傾き・切片',
      difficulty: 1,
      generate: generateLineTwoPoints,
    },
    {
      id: 'quad-range',
      label: '2次関数の変域',
      difficulty: 2,
      generate: generateQuadRange,
    },
    {
      id: 'quad-roc',
      label: '2次関数の変化の割合',
      difficulty: 1,
      generate: generateQuadRoc,
    },
    {
      id: 'parabola-line-intersect',
      label: '放物線と直線の交点',
      difficulty: 2,
      generate: generateParabolaLineIntersect,
    },
  ],
};
