import type { UnitDef } from '../types';
import { expr, geom, nonZero, paren, pick, quad, range, term, val, times } from '../lib';

const sq = (k: number) => `(x ${term(k, '')})^2`;
/** 検算・採点用の式（MathText ではなく式パーサ向け） */
const lin = (k: number, v = 'x') => `(${v}${k < 0 ? '-' : '+'}${Math.abs(k)})`;

const unit: UnitDef = {
  id: 'expand-factor',
  phase: 'phase0',
  order: 2,
  title: '展開・因数分解',
  summary: '乗法公式の意味、因数分解、置き換え、式の値',
  drill: [
    'expand-factor:expand-formula',
    'expand-factor:factor-basic',
    'expand-factor:factor-common',
    'expand-factor:symmetric-val',
  ],
  lessons: [
    {
      title: '展開は長方形の面積',
      formula: '$(x+a)(x+b) = x^2 + (a+b)x + ab$',
      why: [
        '縦 $x+a$、横 $x+b$ の長方形を4つに切ると、面積は $x^2$、$bx$、$ax$、$ab$ になる。',
        '$x$ の項は2枚あるので足し合わせて $(a+b)x$。',
      ],
      figure: geom({
        points: { A: [0, 0], B: [6, 0], C: [8, 0], D: [0, 2], E: [6, 2], F: [8, 2], G: [0, 8], H: [6, 8], I: [8, 8] },
        segments: ['AC', 'CI', 'IG', 'GA', 'BH', 'DF'],
        hidden: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
        lengths: [['A', 'B', 'x'], ['B', 'C', 'b'], ['A', 'D', 'a'], ['D', 'G', 'x']],
        texts: [{ at: [3, 5], text: 'x²' }, { at: [7, 5], text: 'bx' }, { at: [3, 1], text: 'ax' }, { at: [7, 1], text: 'ab' }],
        width: 180,
        alt: '4つの長方形に分けた面積図',
      }),
      ng: '$(x+3)^2 = x^2 + 9$（真ん中の $6x$ を落とす）',
      ok: '$(x+3)^2 = x^2 + 6x + 9$',
    },
    {
      title: '因数分解は逆向き',
      formula: 'まず共通因数。次に公式（和と積、平方、和と差の積）',
      why: [
        '$x^2 + px + q = (x+a)(x+b)$ となるのは $a + b = p$、$ab = q$ のとき。展開の公式を右から左に読んでいるだけ。',
        '積 $q$ の符号で、2数が同符号か異符号かが決まる。',
      ],
      ng: '$2x^2 - 18 = (2x+6)(x-3)$ のまま終える（共通因数が残る）',
      ok: '$2(x^2 - 9) = 2(x+3)(x-3)$',
    },
    {
      title: 'かたまりを1文字と見る',
      formula: '同じ式が2回出たら $A$ と置く。式の値は和と積で表す',
      why: [
        '$(x+y-2)(x-y-2)$ は $A = x - 2$ と置くと $(A+y)(A-y) = A^2 - y^2$。',
        '$a^2 + b^2 = (a+b)^2 - 2ab$、$(a-b)^2 = (a+b)^2 - 4ab$。$a, b$ を求めなくても値が出る。',
      ],
      ng: '全部の項を1つずつ掛けて符号を間違える',
      ok: '並べ替えて共通のかたまりを作る',
    },
  ],
  examples: [
    {
      title: '置き換えて展開',
      difficulty: 2,
      prompt: '$(x+y-2)(x-y-2)$ を展開せよ。',
      steps: ['$A = x - 2$ と置くと $(A+y)(A-y)$。', '$= A^2 - y^2$', '$A$ を戻して $(x-2)^2 - y^2$', '$= x^2 - 4x + 4 - y^2$'],
    },
    {
      title: '式の値',
      difficulty: 2,
      prompt: '$a^2 + b^2 = 19$、$(a-b)^2 = 13$ のとき $ab$ を求めよ。',
      steps: ['$(a-b)^2 = a^2 + b^2 - 2ab$', '$13 = 19 - 2ab$', '$ab = 3$'],
    },
  ],
  generators: [
    {
      id: 'expand',
      title: '乗法公式で展開',
      level: 'practice',
      difficulty: 1,
      drill: 'expand-factor:expand-formula',
      make: (rng) => {
        const a = nonZero(rng, -8, 8);
        const kind = range(rng, 0, 2);
        const b = kind === 0 ? a : kind === 1 ? -a : nonZero(rng, -8, 8);
        const src = `${paren(a)}${paren(b)}`;
        return {
          prompt: `$${kind === 0 ? sq(a) : src}$ を展開せよ。`,
          fields: [expr('展開', quad(1, a + b, a * b).replace(/ /g, ''), 'expanded')],
          hints: ['$x$ の係数は2数の和、定数項は2数の積。', '$(x + a)(x + b) = x^2 + (a + b)x + ab$ に当てはめる。'],
          solution: [`和は $${a + b}$、積は $${a * b}$。`, `$${quad(1, a + b, a * b)}$`],
          params: { a, b },
        };
      },
    },
    {
      id: 'factor',
      title: '因数分解',
      level: 'practice',
      difficulty: 1,
      drill: 'expand-factor:factor-basic',
      make: (rng) => {
        const a = nonZero(rng, -9, 9);
        let b = nonZero(rng, -9, 9);
        if (rng() < 0.25) b = -a;
        return {
          prompt: `$${quad(1, a + b, a * b)}$ を因数分解せよ。`,
          fields: [expr('因数分解', `${lin(a)}${lin(b)}`, 'factored', 2)],
          hints: [`かけて $${a * b}$、足して $${a + b}$ になる2数。`, 'まず「かけて定数項」になる組を並べ、和が合うものを選ぶ。符号に注意。'],
          solution: [`かけて $${a * b}$、足して $${a + b}$ になる2数は $${a}$ と $${b}$。`, `$${paren(a)}${paren(b)}$`],
          params: { b: a + b, c: a * b },
        };
      },
    },
    {
      id: 'common',
      title: '共通因数をくくる',
      level: 'practice',
      difficulty: 2,
      drill: 'expand-factor:factor-common',
      make: (rng) => {
        const k = pick([2, 3, 4, 5, -2, -3], rng);
        const a = nonZero(rng, -6, 6);
        const b = nonZero(rng, -6, 6);
        return {
          prompt: `$${quad(k, k * (a + b), k * a * b)}$ を因数分解せよ。`,
          fields: [expr('因数分解', `${k}${lin(a)}${lin(b)}`, 'factored', 2)],
          hints: [`まず $${k}$ でくくる。`, 'くくったあとのかっこの中を、和と積に注目してさらに分解する。'],
          solution: [`$${k}(${quad(1, a + b, a * b)})$`, `$= ${k}${paren(a)}${paren(b)}$`],
          params: { a: k, b: k * (a + b), c: k * a * b },
        };
      },
    },
    {
      id: 'symmetric',
      title: '和と積から式の値',
      level: 'applied',
      difficulty: 2,
      drill: 'expand-factor:symmetric-val',
      make: (rng) => {
        const s = nonZero(rng, -9, 9);
        // 実数の x, y があるのは s² − 4·xy ≥ 0 のときだけ
        const pr = nonZero(rng, -12, Math.min(12, Math.floor((s * s) / 4)));
        const useDiff = rng() < 0.5;
        const value = useDiff ? s * s - 4 * pr : s * s - 2 * pr;
        return {
          prompt: `$x + y = ${s}$、$xy = ${pr}$ のとき、$${useDiff ? '(x-y)^2' : 'x^2 + y^2'}$ の値を求めよ。`,
          fields: [val('値', value)],
          hints: ['$(x+y)^2$ を展開した式を使う。', '$x + y$ と $xy$ の値だけで表せる形に直す。$x, y$ そのものは求めなくてよい。'],
          solution: [
            useDiff ? '$(x-y)^2 = (x+y)^2 - 4xy$' : '$x^2 + y^2 = (x+y)^2 - 2xy$',
            `$= ${s < 0 ? `(${s})` : s}^2 - ${times(useDiff ? 4 : 2, pr < 0 ? `(${pr})` : pr)} = ${value}$`,
          ],
          params: { s, pr, diff: useDiff ? 1 : 0 },
        };
      },
    },
    {
      id: 'substitute',
      title: 'かたまりを置き換えて展開',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const k = nonZero(rng, -6, 6);
        return {
          prompt: `$(x + y ${term(k, '')})(x - y ${term(k, '')})$ を展開せよ。`,
          fields: [expr('展開', `x^2${2 * k < 0 ? '-' : '+'}${Math.abs(2 * k)}x-y^2+${k * k}`, 'expanded')],
          hints: [`$A = x ${term(k, '')}$ と置く。`, '$(A + y)(A - y) = A^2 - y^2$。最後に $A$ を元に戻す。'],
          solution: [
            `$(A + y)(A - y) = A^2 - y^2$`,
            `$= ${quad(1, 2 * k, k * k)} - y^2$`,
            `よって $x^2 ${term(2 * k, 'x')} - y^2 + ${k * k}$`,
          ],
          params: { k },
        };
      },
    },
    {
      id: 'group',
      title: '組み分けて因数分解',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -7, 7);
        const b = nonZero(rng, -7, 7);
        const shown = `xy ${term(a, 'x')} ${term(b, 'y')} ${term(a * b, '')}`;
        return {
          prompt: `$${shown}$ を因数分解せよ。`,
          fields: [expr('因数分解', `${lin(b)}${lin(a, 'y')}`, 'factored', 2)],
          hints: ['$x$ を含む2項と、残りの2項に分ける。', '前後それぞれで共通因数をくくると、同じかっこが現れる。'],
          solution: [`$x${paren(a, 'y')} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${paren(a, 'y')}$`, `$= ${paren(b)}${paren(a, 'y')}$`],
          params: { a, b },
        };
      },
    },
    {
      id: 'square-diff',
      title: '平方の差で因数分解',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -8, 8);
        const c = range(rng, 1, 3);
        const cy = c === 1 ? 'y' : `${c}y`;
        return {
          prompt: `$x^2 ${term(2 * a, 'x')} + ${a * a} - ${c === 1 ? '' : c * c}y^2$ を因数分解せよ。`,
          fields: [expr('因数分解', `(x+${cy}${a < 0 ? '-' : '+'}${Math.abs(a)})(x-${cy}${a < 0 ? '-' : '+'}${Math.abs(a)})`, 'factored', 2)],
          hints: ['前の3項が平方になる。', '$A^2 - B^2 = (A + B)(A - B)$ の形にする。'],
          solution: [`$${sq(a)} - (${cy})^2$`, `$= (x + ${cy} ${term(a, '')})(x - ${cy} ${term(a, '')})$`],
          params: { a, c },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-mixed',
      title: '2つの展開の差',
      level: 'practice',
      difficulty: 2,
      prompt: '$(x+4)^2 - (x+2)(x-2)$ を計算せよ。',
      fields: [expr('計算', '8x+20', 'expanded')],
      hints: ['後ろの展開はかっこをつけて引く。', '$(x+2)(x-2) = x^2 - 4$。引くと定数の符号が変わる。'],
      solution: ['$x^2 + 8x + 16 - (x^2 - 4)$', '$= 8x + 20$'],
      params: {},
    },
    {
      id: 'b-number',
      title: 'くふうして計算',
      level: 'applied',
      difficulty: 2,
      prompt: '$103^2 - 97^2$ を、因数分解を使って計算せよ。',
      fields: [val('値', 1200)],
      hints: ['和と差の積にする。', '$a^2 - b^2 = (a+b)(a-b)$ に $a = 103$、$b = 97$ を当てはめる。'],
      solution: ['$(103 + 97)(103 - 97)$', '$= 200 \\times 6 = 1200$'],
      params: {},
    },
    {
      id: 'b-value',
      title: '因数分解してから代入',
      level: 'applied',
      difficulty: 2,
      prompt: '$x = 58$、$y = 42$ のとき、$x^2 + 2xy + y^2$ の値を求めよ。',
      fields: [val('値', 10000)],
      hints: ['先に因数分解する。', '$(x+y)^2$ になる。先に $x + y$ を計算する。'],
      solution: ['$(x+y)^2 = 100^2$', '$= 10000$'],
      params: {},
    },
    {
      id: 'b-shift',
      title: 'かたまりの因数分解',
      level: 'applied',
      difficulty: 2,
      prompt: '$(x+3)^2 - 5(x+3) - 14$ を因数分解せよ。',
      fields: [expr('因数分解', '(x-4)(x+5)', 'factored', 2)],
      hints: ['$A = x + 3$ と置く。', '$A^2 - 5A - 14$ を分解してから、$A = x + 3$ を戻して整理する。'],
      solution: ['$A^2 - 5A - 14 = (A-7)(A+2)$', '$= (x-4)(x+5)$'],
      params: {},
    },
    {
      id: 'b-fourth',
      title: '平方の差を作る因数分解',
      level: 'applied',
      difficulty: 3,
      prompt: '$x^4 - 7x^2 + 1$ は、正の数 $a$ を使って $(x^2 + ax + 1)(x^2 - ax + 1)$ と因数分解できる。$a$ の値を求めよ。',
      fields: [val('a =', 3)],
      hints: ['$x^2$ の項を調整して $(x^2+1)^2$ を作る。', '$(x^2+1)^2$ から何を引けば元の式になるかを考え、平方の差にする。'],
      solution: [
        '$x^4 - 7x^2 + 1 = (x^2+1)^2 - 9x^2$',
        '$= (x^2+1)^2 - (3x)^2 = (x^2+3x+1)(x^2-3x+1)$',
        'よって $a = 3$',
      ],
      params: {},
    },
  ],
};

export default unit;
