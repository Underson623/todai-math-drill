import type { DrillModule, Problem, Rng } from '../types';
import {
  formatRadicalLatex,
  formatRadicalPlain,
  fracVal,
  pick,
  randInt,
} from '../mathUtils';

function comb2(n: number): number {
  return (n * (n - 1)) / 2;
}

function countDice(predicate: (a: number, b: number) => boolean): number {
  let count = 0;
  for (let a = 1; a <= 6; a += 1) {
    for (let b = 1; b <= 6; b += 1) {
      if (predicate(a, b)) count += 1;
    }
  }
  return count;
}

function generateDiceSumDiff(rng: Rng): Problem {
  const variant = pick(['sum-eq', 'sum-gte', 'sum-lte', 'diff-eq', 'same'] as const, rng);

  if (variant === 'sum-eq') {
    const s = randInt(2, 12, rng);
    const fav = countDice((a, b) => a + b === s);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:dice-sum:${s}`,
      moduleId: 'probability-basic',
      patternId: 'dice-sum-diff',
      patternLabel: 'さいころ2個の和・差',
      difficulty: 1,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の和が $${s}$ になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 36 通り中、和が ${s} になる組は ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'sum-gte') {
    const s = randInt(4, 11, rng);
    const fav = countDice((a, b) => a + b >= s);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:dice-sum-gte:${s}`,
      moduleId: 'probability-basic',
      patternId: 'dice-sum-diff',
      patternLabel: 'さいころ2個の和・差',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の和が $${s}$ 以上になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 36 通り中、和が ${s} 以上の組は ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'sum-lte') {
    const s = randInt(3, 10, rng);
    const fav = countDice((a, b) => a + b <= s);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:dice-sum-lte:${s}`,
      moduleId: 'probability-basic',
      patternId: 'dice-sum-diff',
      patternLabel: 'さいころ2個の和・差',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の和が $${s}$ 以下になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 36 通り中、和が ${s} 以下の組は ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'diff-eq') {
    const d = randInt(1, 5, rng);
    const fav = countDice((a, b) => Math.abs(a - b) === d);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:dice-diff:${d}`,
      moduleId: 'probability-basic',
      patternId: 'dice-sum-diff',
      patternLabel: 'さいころ2個の和・差',
      difficulty: 1,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の差（大きい方 − 小さい方）が $${d}$ になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `差が ${d} の組は (6 - ${d}) × 2 = ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  const fav = 6;
  const prob = fracVal(fav, 36);
  return {
    signature: 'probability-basic:dice-same',
    moduleId: 'probability-basic',
    patternId: 'dice-sum-diff',
    patternLabel: 'さいころ2個の和・差',
    difficulty: 1,
    prompt: '2 個のさいころを同時に投げるとき、\n2 個とも同じ目が出る確率を求めよ。',
    expected: { kind: 'radical', value: prob },
    answerDisplay: `$${formatRadicalLatex(prob)}$`,
    inputHint: '既約分数で入力（例: 1/6）',
    keypadMode: 'numeric',
    technique: '(1,1)〜(6,6) の 6 通り。6/36 = 1/6',
  };
}

function generateDiceMultiple(rng: Rng): Problem {
  const variant = pick(['sum-mult', 'prod-mult', 'prod-odd'] as const, rng);

  if (variant === 'sum-mult') {
    const m = pick([3, 4, 5, 6], rng);
    const fav = countDice((a, b) => (a + b) % m === 0);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:dice-sum-mult:${m}`,
      moduleId: 'probability-basic',
      patternId: 'dice-multiple',
      patternLabel: 'さいころ2個の倍数',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の和が $${m}$ の倍数になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 36 通り中、和が ${m} の倍数となる組は ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'prod-mult') {
    const m = pick([2, 3, 4, 5, 6], rng);
    const fav = countDice((a, b) => (a * b) % m === 0);
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    const isPrime = m === 2 || m === 3 || m === 5;
    const comp = 36 - fav;
    return {
      signature: `probability-basic:dice-prod-mult:${m}`,
      moduleId: 'probability-basic',
      patternId: 'dice-multiple',
      patternLabel: 'さいころ2個の倍数',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n出た目の積が $${m}$ の倍数になる確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: isPrime
        ? `どちらも ${m} の倍数でないのは ${comp} 通り。1 - ${comp}/36 = ${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`
        : `全 36 通り中、積が ${m} の倍数となる組は ${fav} 通り。${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  const fav = countDice((a, b) => (a * b) % 2 === 1);
  const prob = fracVal(fav, 36);
  return {
    signature: 'probability-basic:dice-prod-odd',
    moduleId: 'probability-basic',
    patternId: 'dice-multiple',
    patternLabel: 'さいころ2個の倍数',
    difficulty: 1,
    prompt: '2 個のさいころを同時に投げるとき、\n出た目の積が奇数になる確率を求めよ。',
    expected: { kind: 'radical', value: prob },
    answerDisplay: `$${formatRadicalLatex(prob)}$`,
    inputHint: '既約分数で入力（例: 1/6）',
    keypadMode: 'numeric',
    technique: '2 個とも奇数のときだけ積が奇数。3 × 3 = 9 通りより 9/36 = 1/4',
  };
}

function generateBallDraw(rng: Rng): Problem {
  let r = randInt(2, 6, rng);
  let w = randInt(2, 6, rng);
  while (r + w > 10) {
    r = randInt(2, 6, rng);
    w = randInt(2, 6, rng);
  }
  const n = r + w;
  const total = comb2(n);
  const variant = pick(['both-red', 'both-white', 'same-color', 'diff-color'] as const, rng);

  if (variant === 'both-red') {
    const fav = comb2(r);
    const prob = fracVal(fav, total);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:ball-rr:${r}:${w}`,
      moduleId: 'probability-basic',
      patternId: 'ball-draw',
      patternLabel: '玉の同時取り出し',
      difficulty: 2,
      prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の入った袋から\n同時に 2 個取り出すとき、2 個とも赤玉である確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 ${total} 通り、赤 2 個は ${fav} 通り。${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'both-white') {
    const fav = comb2(w);
    const prob = fracVal(fav, total);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:ball-ww:${r}:${w}`,
      moduleId: 'probability-basic',
      patternId: 'ball-draw',
      patternLabel: '玉の同時取り出し',
      difficulty: 2,
      prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の入った袋から\n同時に 2 個取り出すとき、2 個とも白玉である確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `全 ${total} 通り、白 2 個は ${fav} 通り。${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'same-color') {
    const favR = comb2(r);
    const favW = comb2(w);
    const fav = favR + favW;
    const prob = fracVal(fav, total);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:ball-same:${r}:${w}`,
      moduleId: 'probability-basic',
      patternId: 'ball-draw',
      patternLabel: '玉の同時取り出し',
      difficulty: 2,
      prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の入った袋から\n同時に 2 個取り出すとき、2 個とも同じ色である確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `赤 2 個 ${favR} 通り + 白 2 個 ${favW} 通り = ${fav} 通り。${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
    };
  }

  const fav = r * w;
  const prob = fracVal(fav, total);
  const plain = formatRadicalPlain(prob);
  return {
    signature: `probability-basic:ball-diff:${r}:${w}`,
    moduleId: 'probability-basic',
    patternId: 'ball-draw',
    patternLabel: '玉の同時取り出し',
    difficulty: 2,
    prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の入った袋から\n同時に 2 個取り出すとき、赤と白が 1 個ずつである確率を求めよ。`,
    expected: { kind: 'radical', value: prob },
    answerDisplay: `$${formatRadicalLatex(prob)}$`,
    inputHint: '既約分数で入力（例: 1/6）',
    keypadMode: 'numeric',
    technique: `全 ${total} 通り、赤白 1 個ずつは ${r} × ${w} = ${fav} 通り。${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
  };
}

function generateComplementEvent(rng: Rng): Problem {
  const variant = pick(
    ['coins', 'dice-parity', 'dice-eq', 'dice-gte', 'balls-red', 'lottery'] as const,
    rng,
  );

  if (variant === 'coins') {
    const n = pick([2, 3, 4], rng);
    const total = 2 ** n;
    const face = pick(['表', '裏'], rng);
    const other = face === '表' ? '裏' : '表';
    const prob = fracVal(total - 1, total);
    return {
      signature: `probability-basic:comp-coin:${n}:${face}`,
      moduleId: 'probability-basic',
      patternId: 'complement-event',
      patternLabel: '余事象（少なくとも1つ）',
      difficulty: 1,
      prompt: `1 枚の硬貨を $${n}$ 回投げるとき、\n少なくとも 1 回は${face}が出る確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `余事象（すべて${other}）は 1/${total}。1 - 1/${total} = ${total - 1}/${total}`,
    };
  }

  if (variant === 'dice-parity') {
    const parity = pick(['偶数', '奇数'], rng);
    const other = parity === '偶数' ? '奇数' : '偶数';
    const prob = fracVal(3, 4);
    return {
      signature: `probability-basic:comp-dice-par:${parity}`,
      moduleId: 'probability-basic',
      patternId: 'complement-event',
      patternLabel: '余事象（少なくとも1つ）',
      difficulty: 1,
      prompt: `2 個のさいころを同時に投げるとき、\n少なくとも 1 個は${parity}の目が出る確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `余事象（2 個とも${other}）は (1/2)^2 = 1/4。1 - 1/4 = 3/4`,
    };
  }

  if (variant === 'dice-eq') {
    const k = randInt(1, 6, rng);
    const prob = fracVal(11, 36);
    return {
      signature: `probability-basic:comp-dice-eq:${k}`,
      moduleId: 'probability-basic',
      patternId: 'complement-event',
      patternLabel: '余事象（少なくとも1つ）',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n少なくとも 1 個は $${k}$ の目が出る確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `余事象（どちらも ${k} 以外）は 25/36。1 - 25/36 = 11/36`,
    };
  }

  if (variant === 'dice-gte') {
    const k = pick([3, 4, 5], rng);
    const below = k - 1;
    const comp = below * below;
    const fav = 36 - comp;
    const prob = fracVal(fav, 36);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:comp-dice-gte:${k}`,
      moduleId: 'probability-basic',
      patternId: 'complement-event',
      patternLabel: '余事象（少なくとも1つ）',
      difficulty: 2,
      prompt: `2 個のさいころを同時に投げるとき、\n少なくとも 1 個は $${k}$ 以上の目が出る確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `余事象（どちらも ${below} 以下）は ${comp}/36。1 - ${comp}/36 = ${fav}/36${plain !== `${fav}/36` ? ` = ${plain}` : ''}`,
    };
  }

  if (variant === 'balls-red') {
    let r = randInt(1, 5, rng);
    let w = randInt(2, 6, rng);
    while (r + w > 10) {
      r = randInt(1, 5, rng);
      w = randInt(2, 6, rng);
    }
    const total = comb2(r + w);
    const comp = comb2(w);
    const fav = total - comp;
    const prob = fracVal(fav, total);
    const plain = formatRadicalPlain(prob);
    return {
      signature: `probability-basic:comp-ball:${r}:${w}`,
      moduleId: 'probability-basic',
      patternId: 'complement-event',
      patternLabel: '余事象（少なくとも1つ）',
      difficulty: 2,
      prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の入った袋から\n同時に 2 個取り出すとき、少なくとも 1 個は赤玉である確率を求めよ。`,
      expected: { kind: 'radical', value: prob },
      answerDisplay: `$${formatRadicalLatex(prob)}$`,
      inputHint: '既約分数で入力（例: 1/6）',
      keypadMode: 'numeric',
      technique: `余事象（2 個とも白玉）は ${comp}/${total}。1 - ${comp}/${total} = ${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
    };
  }

  const n = randInt(5, 10, rng);
  const a = randInt(1, Math.min(4, n - 2), rng);
  const total = comb2(n);
  const comp = comb2(n - a);
  const fav = total - comp;
  const prob = fracVal(fav, total);
  const plain = formatRadicalPlain(prob);
  return {
    signature: `probability-basic:comp-lot:${n}:${a}`,
    moduleId: 'probability-basic',
    patternId: 'complement-event',
    patternLabel: '余事象（少なくとも1つ）',
    difficulty: 2,
    prompt: `$${n}$ 本のうち当たりが $${a}$ 本のくじから\n同時に 2 本引くとき、少なくとも 1 本は当たる確率を求めよ。`,
    expected: { kind: 'radical', value: prob },
    answerDisplay: `$${formatRadicalLatex(prob)}$`,
    inputHint: '既約分数で入力（例: 1/6）',
    keypadMode: 'numeric',
    technique: `余事象（2 本ともはずれ）は ${comp}/${total}。1 - ${comp}/${total} = ${fav}/${total}${plain !== `${fav}/${total}` ? ` = ${plain}` : ''}`,
  };
}

export const probabilityBasicModule: DrillModule = {
  id: 'probability-basic',
  phase: 'phase0',
  title: '確率の基本と余事象',
  shortTitle: '確率',
  description: 'さいころ2個の和・差・倍数、玉の同時取り出し、余事象',
  priority: false,
  patterns: [
    {
      id: 'dice-sum-diff',
      label: 'さいころ2個の和・差',
      difficulty: 1,
      generate: generateDiceSumDiff,
    },
    {
      id: 'dice-multiple',
      label: 'さいころ2個の倍数',
      difficulty: 2,
      generate: generateDiceMultiple,
    },
    {
      id: 'ball-draw',
      label: '玉の同時取り出し',
      difficulty: 2,
      generate: generateBallDraw,
    },
    {
      id: 'complement-event',
      label: '余事象（少なくとも1つ）',
      difficulty: 2,
      generate: generateComplementEvent,
    },
  ],
};
