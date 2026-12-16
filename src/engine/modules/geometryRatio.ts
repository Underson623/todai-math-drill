import type { DrillModule, Problem, Rng } from '../types';
import {
  formatRadicalLatex,
  gcd,
  intVal,
  makeRadical,
  pick,
  randInt,
} from '../mathUtils';

const FAMOUS_TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
];

function generatePythagoras(rng: Rng): Problem {
  const variant = pick(['triple', 'special-45', 'special-3060', 'general'], rng);

  if (variant === 'triple') {
    const [a0, b0, c0] = pick(FAMOUS_TRIPLES, rng);
    const scale = pick([1, 2], rng);
    const a = a0 * scale;
    const b = b0 * scale;
    const c = c0 * scale;
    const askHyp = rng() < 0.5;
    if (askHyp) {
      return {
        signature: `geometry-ratio:pyth-hyp:${a}:${b}`,
        moduleId: 'geometry-ratio',
        patternId: 'pythagoras',
        patternLabel: '三平方の定理',
        difficulty: 1,
        prompt: `直角をはさむ 2 辺が $${a},\\ ${b}$ の直角三角形の\n斜辺の長さを求めよ。`,
        expected: { kind: 'radical', value: intVal(c) },
        answerDisplay: `$${c}$`,
        keypadMode: 'radical',
        technique: `有名比 ${a0}:${b0}:${c0} の ${scale} 倍より斜辺は ${c}`,
      };
    }
    return {
      signature: `geometry-ratio:pyth-leg:${a}:${c}`,
      moduleId: 'geometry-ratio',
      patternId: 'pythagoras',
      patternLabel: '三平方の定理',
      difficulty: 1,
      prompt: `斜辺が $${c}$、他の 1 辺が $${a}$ の直角三角形の\n残り 1 辺の長さを求めよ。`,
      expected: { kind: 'radical', value: intVal(b) },
      answerDisplay: `$${b}$`,
      keypadMode: 'radical',
      technique: `有名比 ${a0}:${b0}:${c0} の ${scale} 倍より残りの辺は ${b}`,
    };
  }

  if (variant === 'special-45') {
    const leg = randInt(2, 9, rng);
    const hyp = makeRadical(leg, 2, 1);
    return {
      signature: `geometry-ratio:pyth-45:${leg}`,
      moduleId: 'geometry-ratio',
      patternId: 'pythagoras',
      patternLabel: '三平方の定理',
      difficulty: 1,
      prompt: `直角をはさむ 2 辺がともに $${leg}$ の\n直角二等辺三角形の斜辺を求めよ。`,
      expected: { kind: 'radical', value: hyp },
      answerDisplay: `$${formatRadicalLatex(hyp)}$`,
      keypadMode: 'radical',
      technique: `1 : 1 : √2 の比より、斜辺は ${leg} × √2 = ${leg}√2`,
    };
  }

  if (variant === 'special-3060') {
    const shortLeg = randInt(2, 8, rng);
    const longLeg = makeRadical(shortLeg, 3, 1);
    const hyp = shortLeg * 2;
    return {
      signature: `geometry-ratio:pyth-3060:${shortLeg}`,
      moduleId: 'geometry-ratio',
      patternId: 'pythagoras',
      patternLabel: '三平方の定理',
      difficulty: 1,
      prompt: `斜辺が $${hyp}$、他の 1 辺が $${shortLeg}$ の直角三角形の\n残り 1 辺の長さを求めよ。`,
      expected: { kind: 'radical', value: longLeg },
      answerDisplay: `$${formatRadicalLatex(longLeg)}$`,
      keypadMode: 'radical',
      technique: `斜辺と短辺が 2:1 なので 1 : 2 : √3 の比より ${shortLeg}√3`,
    };
  }

  // General radical calculation
  const askHyp = rng() < 0.55;
  if (askHyp) {
    const a = randInt(2, 6, rng);
    let b = randInt(2, 7, rng);
    while (a === b) b = randInt(2, 7, rng);
    const sumSq = a * a + b * b;
    const ans = makeRadical(1, sumSq, 1);
    return {
      signature: `geometry-ratio:pyth-gen-h:${Math.min(a, b)}:${Math.max(a, b)}`,
      moduleId: 'geometry-ratio',
      patternId: 'pythagoras',
      patternLabel: '三平方の定理',
      difficulty: 2,
      prompt: `直角をはさむ 2 辺が $${a},\\ ${b}$ の直角三角形の\n斜辺の長さを求めよ。`,
      expected: { kind: 'radical', value: ans },
      answerDisplay: `$${formatRadicalLatex(ans)}$`,
      keypadMode: 'radical',
      technique: `√(${a}^2 + ${b}^2) = √${sumSq} を簡単化する`,
    };
  }

  const a = randInt(2, 6, rng);
  const c = a + randInt(2, 5, rng);
  const diffSq = c * c - a * a;
  const ans = makeRadical(1, diffSq, 1);
  return {
    signature: `geometry-ratio:pyth-gen-l:${a}:${c}`,
    moduleId: 'geometry-ratio',
    patternId: 'pythagoras',
    patternLabel: '三平方の定理',
    difficulty: 2,
    prompt: `斜辺が $${c}$、他の 1 辺が $${a}$ の直角三角形の\n残り 1 辺の長さを求めよ。`,
    expected: { kind: 'radical', value: ans },
    answerDisplay: `$${formatRadicalLatex(ans)}$`,
    keypadMode: 'radical',
    technique: `√(${c}^2 - ${a}^2) = √((${c}+${a})(${c}-${a})) = √${diffSq} を簡単化`,
  };
}

function pickCoprimePair(rng: Rng): [number, number] {
  const pairs: [number, number][] = [];
  for (let m = 1; m <= 5; m += 1) {
    for (let n = m + 1; n <= 7; n += 1) {
      if (gcd(m, n) === 1) pairs.push([m, n]);
    }
  }
  return pick(pairs, rng);
}

function generateSimilarArea(rng: Rng): Problem {
  const [m, n] = pickCoprimePair(rng);
  const askRatio = rng() < 0.45;

  if (askRatio) {
    return {
      signature: `geometry-ratio:sim-ratio:${m}:${n}`,
      moduleId: 'geometry-ratio',
      patternId: 'similar-area',
      patternLabel: '相似比と面積比',
      difficulty: 1,
      prompt: `相似比が $${m} : ${n}$ の 2 つの図形がある。\n面積比を最も簡単な整数比で求めよ。`,
      expected: { kind: 'ratio', values: [m * m, n * n] },
      answerDisplay: `$${m * m} : ${n * n}$`,
      slotLabels: ['左', '右'],
      slotSeparator: ':',
      inputHint: '2乗を忘れずに',
      keypadMode: 'numeric',
      technique: `面積比は相似比の2乗: ${m}^2 : ${n}^2 = ${m * m} : ${n * n}`,
    };
  }

  const k = randInt(1, 5, rng);
  const sSmall = k * m * m;
  const sLarge = k * n * n;
  return {
    signature: `geometry-ratio:sim-area:${m}:${n}:${k}`,
    moduleId: 'geometry-ratio',
    patternId: 'similar-area',
    patternLabel: '相似比と面積比',
    difficulty: 1,
    prompt: `相似比が $${m} : ${n}$ の 2 図形で、\n小さい方の面積が $${sSmall}$ のとき、大きい方の面積を求めよ。`,
    expected: { kind: 'radical', value: intVal(sLarge) },
    answerDisplay: `$${sLarge}$`,
    keypadMode: 'numeric',
    technique: `面積比 ${m * m} : ${n * n} より ${sSmall} × (${n * n}/${m * m}) = ${sLarge}`,
  };
}

function generateBaseAreaRatio(rng: Rng): Problem {
  const [m, n] = pickCoprimePair(rng);
  const askFromTotal = rng() < 0.55;

  if (askFromTotal) {
    const unit = randInt(2, 7, rng);
    const total = unit * (m + n);
    const askLeft = rng() < 0.5;
    const ans = askLeft ? unit * m : unit * n;
    const targetName = askLeft ? '△ABD' : '△ADC';
    return {
      signature: `geometry-ratio:base-total:${m}:${n}:${unit}:${askLeft ? 'L' : 'R'}`,
      moduleId: 'geometry-ratio',
      patternId: 'base-area-ratio',
      patternLabel: '底辺比と面積比',
      difficulty: 2,
      prompt: `△ABC の辺 BC 上に点 D をとり $BD : DC = ${m} : ${n}$ とする。\n△ABC の面積が $${total}$ のとき、${targetName} の面積を求めよ。`,
      expected: { kind: 'radical', value: intVal(ans) },
      answerDisplay: `$${ans}$`,
      keypadMode: 'numeric',
      technique: `高さ共通なので面積比は底辺比そのまま: ${total} × ${askLeft ? m : n}/(${m}+${n}) = ${ans}`,
    };
  }

  const unit = randInt(2, 8, rng);
  const leftArea = unit * m;
  const rightArea = unit * n;
  return {
    signature: `geometry-ratio:base-side:${m}:${n}:${unit}`,
    moduleId: 'geometry-ratio',
    patternId: 'base-area-ratio',
    patternLabel: '底辺比と面積比',
    difficulty: 2,
    prompt: `△ABC の辺 BC 上に点 D をとり $BD : DC = ${m} : ${n}$ とする。\n△ABD の面積が $${leftArea}$ のとき、△ADC の面積を求めよ。`,
    expected: { kind: 'radical', value: intVal(rightArea) },
    answerDisplay: `$${rightArea}$`,
    keypadMode: 'numeric',
    technique: `高さ共通の三角形は底辺比＝面積比: ${leftArea} × (${n}/${m}) = ${rightArea}`,
  };
}

function generateCircleAngle(rng: Rng): Problem {
  const variant = pick(['inscribed-from-center', 'center-from-inscribed', 'diameter-90'], rng);

  if (variant === 'inscribed-from-center') {
    const x = randInt(18, 76, rng);
    const center = x * 2;
    return {
      signature: `geometry-ratio:circle-inscribed:${center}`,
      moduleId: 'geometry-ratio',
      patternId: 'circle-angle',
      patternLabel: '円周角・中心角・直径90°',
      difficulty: 1,
      prompt: `同じ弧に対する中心角が $${center}^\\circ$ のとき、\n円周角の大きさ（度）を求めよ。`,
      expected: { kind: 'radical', value: intVal(x) },
      answerDisplay: `$${x}^\\circ$`,
      keypadMode: 'numeric',
      technique: `円周角 = 中心角 ÷ 2 = ${center} ÷ 2 = ${x}°`,
    };
  }

  if (variant === 'center-from-inscribed') {
    const inscribed = randInt(22, 74, rng);
    const center = inscribed * 2;
    return {
      signature: `geometry-ratio:circle-center:${inscribed}`,
      moduleId: 'geometry-ratio',
      patternId: 'circle-angle',
      patternLabel: '円周角・中心角・直径90°',
      difficulty: 1,
      prompt: `同じ弧に対する円周角が $${inscribed}^\\circ$ のとき、\n中心角の大きさ（度）を求めよ。`,
      expected: { kind: 'radical', value: intVal(center) },
      answerDisplay: `$${center}^\\circ$`,
      keypadMode: 'numeric',
      technique: `中心角 = 円周角 × 2 = ${inscribed} × 2 = ${center}°`,
    };
  }

  const alpha = randInt(16, 74, rng);
  const beta = 90 - alpha;
  return {
    signature: `geometry-ratio:circle-diam:${alpha}`,
    moduleId: 'geometry-ratio',
    patternId: 'circle-angle',
    patternLabel: '円周角・中心角・直径90°',
    difficulty: 1,
    prompt: `円の直径 AB と円周上の点 C でつくる △ABC において、\n$\\angle CAB = ${alpha}^\\circ$ のとき $\\angle CBA$（度）を求めよ。`,
    expected: { kind: 'radical', value: intVal(beta) },
    answerDisplay: `$${beta}^\\circ$`,
    keypadMode: 'numeric',
    technique: `直径の円周角 ∠ACB = 90° より ∠CBA = 90° - ${alpha}° = ${beta}°`,
  };
}

export const geometryRatioModule: DrillModule = {
  id: 'geometry-ratio',
  phase: 'phase0',
  title: '三平方の定理・相似と面積比',
  shortTitle: '図形・比',
  description: '三平方の定理、相似比と面積比、底辺比と面積比、円周角と直径90°',
  priority: false,
  patterns: [
    {
      id: 'pythagoras',
      label: '三平方の定理',
      difficulty: 1,
      generate: generatePythagoras,
    },
    {
      id: 'similar-area',
      label: '相似比と面積比',
      difficulty: 1,
      generate: generateSimilarArea,
    },
    {
      id: 'base-area-ratio',
      label: '底辺比と面積比',
      difficulty: 2,
      generate: generateBaseAreaRatio,
    },
    {
      id: 'circle-angle',
      label: '円周角・中心角・直径90°',
      difficulty: 1,
      generate: generateCircleAngle,
    },
  ],
};
