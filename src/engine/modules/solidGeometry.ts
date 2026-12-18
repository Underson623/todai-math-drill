import type { DrillModule, Problem, Rng } from '../types';
import {
  formatRadicalLatex,
  formatRadicalPlain,
  intVal,
  makeRadical,
  pick,
  randInt,
} from '../mathUtils';

const INTEGER_CUBOIDS: readonly [number, number, number][] = [
  [1, 2, 2],
  [2, 3, 6],
  [1, 4, 8],
  [2, 4, 4],
  [3, 4, 12],
  [4, 4, 7],
];

const CONE_TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 6, 10],
  [8, 15, 17],
  [9, 12, 15],
];

const CONE_VOLUME_TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 6, 10],
];

// [baseSide s, lateralEdge e] with even s = 2k and e^2 > 2k^2
const PYRAMID_CASES: readonly [number, number][] = [
  [4, 3],
  [4, 4],
  [4, 6],
  [6, 5],
  [6, 6],
  [6, 7],
  [6, 9],
  [8, 6],
  [8, 8],
  [8, 9],
  [10, 13],
  [12, 9],
  [12, 10],
];

const PYRAMID_VOLUME_CASES: readonly [number, number][] = [
  [4, 3],
  [6, 5],
  [6, 6],
  [6, 9],
  [8, 6],
  [12, 9],
];

function generateCuboidDiagonal(rng: Rng): Problem {
  let a: number;
  let b: number;
  let c: number;

  if (rng() < 0.35) {
    [a, b, c] = pick(INTEGER_CUBOIDS, rng);
  } else {
    a = randInt(2, 7, rng);
    b = randInt(2, 7, rng);
    c = randInt(2, 8, rng);
    while (a === b && b === c) {
      c = randInt(2, 8, rng);
    }
  }

  const sumSq = a * a + b * b + c * c;
  const ans = makeRadical(1, sumSq, 1);
  const plain = formatRadicalPlain(ans);
  const sortedKey = [a, b, c].sort((x, y) => x - y).join(':');

  return {
    signature: `solid-geometry:cuboid:${sortedKey}`,
    moduleId: 'solid-geometry',
    patternId: 'cuboid-diagonal',
    patternLabel: '直方体の対角線',
    difficulty: 2,
    prompt: `縦 $${a}$、横 $${b}$、高さ $${c}$ の直方体の\n対角線の長さを求めよ。`,
    expected: { kind: 'radical', value: ans },
    answerDisplay: `$${formatRadicalLatex(ans)}$`,
    keypadMode: 'radical',
    technique: `√(${a}^2 + ${b}^2 + ${c}^2) = √${sumSq}${ans.num > 1 || ans.rad === 1 ? ` = ${plain}` : ''}`,
  };
}

function generateCubeDiagonal(rng: Rng): Problem {
  const variant = pick(['from-edge', 'from-diag-rad', 'from-diag-int'] as const, rng);

  if (variant === 'from-edge') {
    const a = randInt(2, 10, rng);
    const ans = makeRadical(a, 3, 1);
    return {
      signature: `solid-geometry:cube-edge:${a}`,
      moduleId: 'solid-geometry',
      patternId: 'cube-diagonal',
      patternLabel: '立方体の対角線',
      difficulty: 1,
      prompt: `1 辺の長さが $${a}$ の立方体の\n対角線の長さを求めよ。`,
      expected: { kind: 'radical', value: ans },
      answerDisplay: `$${formatRadicalLatex(ans)}$`,
      keypadMode: 'radical',
      technique: `立方体の対角線は 1 辺 × √3 なので ${a}√3`,
    };
  }

  if (variant === 'from-diag-rad') {
    const a = randInt(2, 9, rng);
    return {
      signature: `solid-geometry:cube-diag-rad:${a}`,
      moduleId: 'solid-geometry',
      patternId: 'cube-diagonal',
      patternLabel: '立方体の対角線',
      difficulty: 1,
      prompt: `対角線の長さが $${a}\\sqrt{3}$ の立方体の\n1 辺の長さを求めよ。`,
      expected: { kind: 'radical', value: intVal(a) },
      answerDisplay: `$${a}$`,
      keypadMode: 'radical',
      technique: `対角線 = 1 辺 × √3 より、1 辺は ${a}√3 ÷ √3 = ${a}`,
    };
  }

  const d = pick([3, 6, 9, 12], rng);
  const ans = makeRadical(d, 3, 3);
  const plain = formatRadicalPlain(ans);
  return {
    signature: `solid-geometry:cube-diag-int:${d}`,
    moduleId: 'solid-geometry',
    patternId: 'cube-diagonal',
    patternLabel: '立方体の対角線',
    difficulty: 2,
    prompt: `対角線の長さが $${d}$ の立方体の\n1 辺の長さを求めよ。`,
    expected: { kind: 'radical', value: ans },
    answerDisplay: `$${formatRadicalLatex(ans)}$`,
    keypadMode: 'radical',
    technique: `${d} ÷ √3 を有理化すると ${d}√3/3 = ${plain}`,
  };
}

function generateConeHeightVolume(rng: Rng): Problem {
  const variant = pick(['height-triple', 'height-radical', 'volume'] as const, rng);

  if (variant === 'height-triple') {
    const [r, h, l] = pick(CONE_TRIPLES, rng);
    return {
      signature: `solid-geometry:cone-ht:${r}:${l}`,
      moduleId: 'solid-geometry',
      patternId: 'cone-height-volume',
      patternLabel: '円錐の高さ・体積',
      difficulty: 2,
      prompt: `底面の半径が $${r}$、母線の長さが $${l}$ の\n円錐の高さを求めよ。`,
      expected: { kind: 'radical', value: intVal(h) },
      answerDisplay: `$${h}$`,
      keypadMode: 'radical',
      technique: `高さ = √(${l}^2 - ${r}^2) = √${l * l - r * r} = ${h}`,
    };
  }

  if (variant === 'height-radical') {
    let r = randInt(2, 5, rng);
    let l = r + randInt(2, 5, rng);
    let diff = l * l - r * r;
    while (Number.isInteger(Math.sqrt(diff))) {
      r = randInt(2, 5, rng);
      l = r + randInt(2, 5, rng);
      diff = l * l - r * r;
    }
    const h = makeRadical(1, diff, 1);
    const plain = formatRadicalPlain(h);
    return {
      signature: `solid-geometry:cone-hr:${r}:${l}`,
      moduleId: 'solid-geometry',
      patternId: 'cone-height-volume',
      patternLabel: '円錐の高さ・体積',
      difficulty: 2,
      prompt: `底面の半径が $${r}$、母線の長さが $${l}$ の\n円錐の高さを求めよ。`,
      expected: { kind: 'radical', value: h },
      answerDisplay: `$${formatRadicalLatex(h)}$`,
      keypadMode: 'radical',
      technique: `高さ = √(${l}^2 - ${r}^2) = √${diff}${h.num > 1 ? ` = ${plain}` : ''}`,
    };
  }

  const [r, h, l] = pick(CONE_VOLUME_TRIPLES, rng);
  const vCoeff = (r * r * h) / 3;
  return {
    signature: `solid-geometry:cone-vol:${r}:${l}`,
    moduleId: 'solid-geometry',
    patternId: 'cone-height-volume',
    patternLabel: '円錐の高さ・体積',
    difficulty: 2,
    prompt: `底面の半径が $${r}$、母線の長さが $${l}$ の円錐がある。\n体積を $V\\pi$ とするとき、$V$ を求めよ。`,
    expected: { kind: 'radical', value: intVal(vCoeff) },
    answerDisplay: `$${vCoeff}\\pi$（$V = ${vCoeff}$）`,
    inputHint: 'π の前の数のみ入力',
    keypadMode: 'numeric',
    technique: `高さ h = √(${l}^2 - ${r}^2) = ${h}。体積は ${r}^2 × ${h} ÷ 3 = ${vCoeff}（×π）`,
  };
}

function generateSquarePyramid(rng: Rng): Problem {
  const variant = pick(['slant-height', 'height', 'volume'] as const, rng);

  if (variant === 'slant-height') {
    const [s, e] = pick(PYRAMID_CASES, rng);
    const half = s / 2;
    const diff = e * e - half * half;
    const ans = makeRadical(1, diff, 1);
    const plain = formatRadicalPlain(ans);
    return {
      signature: `solid-geometry:pyr-slant:${s}:${e}`,
      moduleId: 'solid-geometry',
      patternId: 'square-pyramid',
      patternLabel: '正四角錐の高さ・体積',
      difficulty: 2,
      prompt: `底面の 1 辺が $${s}$、他の辺がすべて $${e}$ の正四角錐がある。\n側面（二等辺三角形）の高さを求めよ。`,
      expected: { kind: 'radical', value: ans },
      answerDisplay: `$${formatRadicalLatex(ans)}$`,
      keypadMode: 'radical',
      technique: `底面の半分は ${half}。側面の高さ = √(${e}^2 - ${half}^2) = √${diff}${ans.num > 1 || ans.rad === 1 ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'height') {
    const [s, e] = pick(PYRAMID_CASES, rng);
    const half = s / 2;
    const halfDiagSq = 2 * half * half;
    const diff = e * e - halfDiagSq;
    const ans = makeRadical(1, diff, 1);
    const plain = formatRadicalPlain(ans);
    return {
      signature: `solid-geometry:pyr-h:${s}:${e}`,
      moduleId: 'solid-geometry',
      patternId: 'square-pyramid',
      patternLabel: '正四角錐の高さ・体積',
      difficulty: 3,
      prompt: `底面の 1 辺が $${s}$、他の辺がすべて $${e}$ の正四角錐がある。\nこの正四角錐の高さを求めよ。`,
      expected: { kind: 'radical', value: ans },
      answerDisplay: `$${formatRadicalLatex(ans)}$`,
      keypadMode: 'radical',
      technique: `底面対角線の半分は ${half}√2。高さ = √(${e}^2 - ${halfDiagSq}) = √${diff}${ans.num > 1 || ans.rad === 1 ? ` = ${plain}` : ''}`,
    };
  }

  const [s, e] = pick(PYRAMID_VOLUME_CASES, rng);
  const half = s / 2;
  const halfDiagSq = 2 * half * half;
  const hSq = e * e - halfDiagSq;
  const hVal = makeRadical(1, hSq, 1);
  const vol = makeRadical(s * s, hSq, 3);
  const hPlain = formatRadicalPlain(hVal);
  const volPlain = formatRadicalPlain(vol);
  return {
    signature: `solid-geometry:pyr-vol:${s}:${e}`,
    moduleId: 'solid-geometry',
    patternId: 'square-pyramid',
    patternLabel: '正四角錐の高さ・体積',
    difficulty: 3,
    prompt: `底面の 1 辺が $${s}$、他の辺がすべて $${e}$ の正四角錐がある。\nこの正四角錐の体積を求めよ。`,
    expected: { kind: 'radical', value: vol },
    answerDisplay: `$${formatRadicalLatex(vol)}$`,
    inputHint: '既約分数・簡単化した根号で入力',
    keypadMode: 'radical',
    technique: `高さ h = √(${e}^2 - ${halfDiagSq}) = ${hPlain}。体積 = ${s}^2 × ${hPlain} ÷ 3 = ${volPlain}`,
  };
}

export const solidGeometryModule: DrillModule = {
  id: 'solid-geometry',
  phase: 'phase0',
  title: '空間図形と三平方の定理',
  shortTitle: '空間図形',
  description: '直方体・立方体の対角線、円錐の高さと体積、正四角錐',
  priority: false,
  patterns: [
    {
      id: 'cuboid-diagonal',
      label: '直方体の対角線',
      difficulty: 2,
      generate: generateCuboidDiagonal,
    },
    {
      id: 'cube-diagonal',
      label: '立方体の対角線',
      difficulty: 1,
      generate: generateCubeDiagonal,
    },
    {
      id: 'cone-height-volume',
      label: '円錐の高さ・体積',
      difficulty: 2,
      generate: generateConeHeightVolume,
    },
    {
      id: 'square-pyramid',
      label: '正四角錐の高さ・体積',
      difficulty: 3,
      generate: generateSquarePyramid,
    },
  ],
};
