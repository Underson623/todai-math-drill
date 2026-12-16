import type { DrillModule, Problem, Rng } from '../types';
import {
  formatLinearLatex,
  formatRadicalLatex,
  formatSignedTerm,
  fracVal,
  intVal,
  lcm,
  pick,
  pickNonZero,
  randInt,
} from '../mathUtils';

function formatTwoVarEq(a: number, b: number, rhs: number): string {
  const left = `${formatSignedTerm(a, 'x', true)}${formatSignedTerm(b, 'y', false)}`;
  return `${left} = ${rhs}`;
}

function generateElimOneStep(rng: Rng): Problem {
  const x = pickNonZero(-6, 6, rng);
  const y = pickNonZero(-6, 6, rng);
  const method = pick(['add-elim-y', 'sub-elim-x', 'subst-y'], rng);

  if (method === 'add-elim-y') {
    const a1 = randInt(1, 4, rng);
    const a2 = randInt(1, 4, rng);
    const b = randInt(1, 5, rng);
    const r1 = a1 * x + b * y;
    const r2 = a2 * x - b * y;
    return {
      signature: `linear-speed:add:${a1}:${a2}:${b}:${x}:${y}`,
      moduleId: 'linear-speed',
      patternId: 'elim-one-step',
      patternLabel: '連立1手消去',
      difficulty: 1,
      prompt: `次の連立方程式から $x$ の値を求めよ。\n$${formatTwoVarEq(a1, b, r1)}$\n$${formatTwoVarEq(a2, -b, r2)}$`,
      expected: { kind: 'radical', value: intVal(x) },
      answerDisplay: `$x = ${x}$`,
      keypadMode: 'numeric',
      technique: `2式をそのまま足して y を消去: ${a1 + a2}x = ${r1 + r2} より x = ${x}`,
    };
  }

  if (method === 'sub-elim-x') {
    const a = randInt(1, 4, rng);
    const b1 = pickNonZero(-4, 4, rng);
    let b2 = pickNonZero(-4, 4, rng);
    while (b2 === b1) {
      b2 = pickNonZero(-4, 4, rng);
    }
    const r1 = a * x + b1 * y;
    const r2 = a * x + b2 * y;
    return {
      signature: `linear-speed:sub:${a}:${b1}:${b2}:${x}:${y}`,
      moduleId: 'linear-speed',
      patternId: 'elim-one-step',
      patternLabel: '連立1手消去',
      difficulty: 1,
      prompt: `次の連立方程式から $y$ の値を求めよ。\n$${formatTwoVarEq(a, b1, r1)}$\n$${formatTwoVarEq(a, b2, r2)}$`,
      expected: { kind: 'radical', value: intVal(y) },
      answerDisplay: `$y = ${y}$`,
      keypadMode: 'numeric',
      technique: `上式 − 下式で x を消去（引き算の符号に注意）: (${b1 - b2})y = ${r1 - r2}`,
    };
  }

  // Substitution: y = kx + d and mx + y = e
  const k = pick([-3, -2, 2, 3], rng);
  const d = y - k * x;
  let m = pickNonZero(-3, 3, rng);
  while (m + k === 0) {
    m = pickNonZero(-3, 3, rng);
  }
  const e = m * x + y;
  return {
    signature: `linear-speed:subst:${k}:${d}:${m}:${x}:${y}`,
    moduleId: 'linear-speed',
    patternId: 'elim-one-step',
    patternLabel: '連立1手消去',
    difficulty: 1,
    prompt: `次の連立方程式から $x$ の値を求めよ。\n$y = ${formatLinearLatex(k, d)}$\n$${formatTwoVarEq(m, 1, e)}$`,
    expected: { kind: 'radical', value: intVal(x) },
    answerDisplay: `$x = ${x}$`,
    keypadMode: 'numeric',
    technique: `y を下の式に代入して (${m + k})x + (${d}) = ${e} より x = ${x}`,
  };
}

interface PondCase {
  sum: number;
  diff: number;
}

const POND_CASES: readonly PondCase[] = [
  { sum: 120, diff: 40 },
  { sum: 140, diff: 20 },
  { sum: 150, diff: 30 },
  { sum: 150, diff: 50 },
  { sum: 160, diff: 40 },
  { sum: 180, diff: 60 },
  { sum: 200, diff: 40 },
  { sum: 200, diff: 50 },
  { sum: 240, diff: 60 },
  { sum: 240, diff: 80 },
  { sum: 180, diff: 30 },
  { sum: 210, diff: 30 },
];

function generatePondMeetCatch(rng: Rng): Problem {
  const { sum, diff } = pick(POND_CASES, rng);
  const x = (sum + diff) / 2;
  const y = (sum - diff) / 2;
  const baseL = lcm(sum, diff);
  const mult = baseL < 600 ? Math.ceil(600 / baseL) : pick([1, 2], rng);
  const L = baseL * mult;
  const tMeet = L / sum;
  const tCatch = L / diff;

  return {
    signature: `linear-speed:pond:${L}:${x}:${y}`,
    moduleId: 'linear-speed',
    patternId: 'pond-meet-catch',
    patternLabel: '池の出会い・追いつき',
    difficulty: 2,
    prompt: `1周 $${L}$ m の池を A, B が同時出発。\n反対方向で $${tMeet}$ 分後に出会い、同じ方向で $${tCatch}$ 分後に A が B に追いつく。\n分速 $x, y$ m（$x > y$）を求めよ。`,
    expected: { kind: 'pair', values: [intVal(x), intVal(y)] },
    answerDisplay: `$x = ${x},\\ y = ${y}$`,
    slotLabels: ['速い方 x', '遅い方 y'],
    slotSeparator: ',',
    inputHint: '和と差から x, y を暗算',
    keypadMode: 'numeric',
    technique: `和 x + y = ${L}/${tMeet} = ${sum}、差 x - y = ${L}/${tCatch} = ${diff} → x = (${sum}+${diff})/2 = ${x}`,
  };
}

function generateSpeedTimeEq(rng: Rng): Problem {
  const variant = pick(['unit-convert', 'split-trip'], rng);

  if (variant === 'unit-convert') {
    const mins = pick([10, 12, 15, 20, 30, 40, 45, 50], rng);
    const speedKmh = pick([4, 6, 8, 9, 12, 15, 18, 24, 30, 36, 48, 60], rng);
    const dist = fracVal(speedKmh * mins, 60);
    return {
      signature: `linear-speed:conv:${speedKmh}:${mins}`,
      moduleId: 'linear-speed',
      patternId: 'speed-time-eq',
      patternLabel: '速さ変換・時間t方程式',
      difficulty: 2,
      prompt: `時速 $${speedKmh}$ km で $${mins}$ 分間進んだときの\n道のりは何 km か。`,
      expected: { kind: 'radical', value: dist },
      answerDisplay: `$${formatRadicalLatex(dist)}$ km`,
      inputHint: '整数または既約分数で入力',
      keypadMode: 'numeric',
      technique: `${mins} 分 = ${mins}/60 時間なので ${speedKmh} × (${mins}/60) を約分`,
    };
  }

  // Split trip: walk at v1 m/min for t min, run at v2 m/min for (T - t) min, total D m
  const v1 = pick([50, 60, 70, 80], rng);
  const v2 = v1 + pick([60, 80, 100, 120], rng);
  const totalT = randInt(10, 20, rng);
  const tWalk = randInt(2, totalT - 2, rng);
  const totalD = v1 * tWalk + v2 * (totalT - tWalk);

  return {
    signature: `linear-speed:split:${v1}:${v2}:${totalT}:${tWalk}`,
    moduleId: 'linear-speed',
    patternId: 'speed-time-eq',
    patternLabel: '速さ変換・時間t方程式',
    difficulty: 2,
    prompt: `$${totalD}$ m の道のりを、最初分速 $${v1}$ m で $t$ 分歩き、\n残りを分速 $${v2}$ m で走ると合計 $${totalT}$ 分かかった。\n歩いた時間 $t$（分）を求めよ。`,
    expected: { kind: 'radical', value: intVal(tWalk) },
    answerDisplay: `$t = ${tWalk}$ 分`,
    keypadMode: 'numeric',
    technique: `${v1}t + ${v2}(${totalT} - t) = ${totalD} → ${v2 - v1}t = ${v2 * totalT - totalD} より t = ${tWalk}`,
  };
}

export const linearSpeedModule: DrillModule = {
  id: 'linear-speed',
  phase: 'phase0',
  title: '連立方程式・速さの暗算',
  shortTitle: '連立・速さ',
  description: '加減・代入の1手消去、池の出会い・追いつき、速さ変換と時間t方程式',
  priority: true,
  patterns: [
    {
      id: 'elim-one-step',
      label: '連立1手消去',
      difficulty: 1,
      generate: generateElimOneStep,
    },
    {
      id: 'pond-meet-catch',
      label: '池の出会い・追いつき',
      difficulty: 2,
      generate: generatePondMeetCatch,
    },
    {
      id: 'speed-time-eq',
      label: '速さ変換・時間t方程式',
      difficulty: 2,
      generate: generateSpeedTimeEq,
    },
  ],
};
