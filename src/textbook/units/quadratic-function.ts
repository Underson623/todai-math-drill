import type { UnitDef } from '../types';
import { frac, linear, pick, plot, range, set, sgn, surd, term, tex, val, texSet, times } from '../lib';

/** a = n/d の x² の係数表示 */
const coef = (n: number, d: number) =>
  d === 1 ? term(n, '', true).replace(/^(-?)1$/, '$1') : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
const A = [
  [1, 1],
  [2, 1],
  [-1, 1],
  [-2, 1],
  [1, 2],
  [-1, 2],
  [1, 4],
  [1, 3],
] as const;

const unit: UnitDef = {
  id: 'quadratic-function',
  phase: 'phase0',
  order: 7,
  title: '2次関数 y=ax²',
  summary: '変域・変化の割合・放物線と直線・等積変形',
  drill: [
    'functions-quick:quad-range',
    'functions-quick:quad-roc',
    'functions-quick:parabola-line-intersect',
  ],
  lessons: [
    {
      title: '変域は「0をまたぐか」を見る',
      formula: '$y = ax^2$ の変域は、両端の値と、$x = 0$ を含むなら $0$ も候補にする',
      why: [
        '$x^2$ は $0$ 以上で、$x = 0$ のときだけ $0$。だから $a > 0$ なら $y = 0$ が底、$a < 0$ なら $y = 0$ が天井になる。',
        '$x$ の範囲が $0$ をまたぐと、グラフは途中で折り返すので、端の値だけでは底（天井）を見落とす。',
      ],
      figure: plot({
        x: [-3, 5],
        y: [-1, 10],
        parabolas: [{ a: 0.5, from: -2, to: 4 }],
        box: [-2, 4, 0, 8],
        points: [{ at: [-2, 2], label: '(-2,2)' }, { at: [4, 8], label: '(4,8)' }, { at: [0, 0] }],
        alt: 'x が -2 から 4 のときの放物線と変域の長方形',
      }),
      ng: '$-2 \\leqq x \\leqq 4$ で $y = \\frac{1}{2}x^2$ の変域を $2 \\leqq y \\leqq 8$ とする（端の値だけ）',
      ok: '$0$ をまたぐので最小は $0$。$0 \\leqq y \\leqq 8$',
    },
    {
      title: '変化の割合は a(p+q)',
      formula: '$x$ が $p$ から $q$ まで増えるときの変化の割合 $= a(p+q)$',
      why: [
        '変化の割合 $= \\frac{aq^2 - ap^2}{q - p}$。分子は $a(q-p)(q+p)$ と因数分解できる。',
        '$q - p$ が約分されて $a(p+q)$ が残る。これはグラフ上の2点を結ぶ直線の傾きと同じ。',
      ],
      ng: '$x = p$ と $x = q$ での $y$ の値の比を答える、または $y$ の増加量だけを答える',
      ok: '$\\frac{y の増加量}{x の増加量}$。公式なら $a(p+q)$',
    },
    {
      title: '放物線と直線・等積変形',
      formula: '交点は $ax^2 = mx + n$ の解。面積が等しい点は、底辺に平行な直線上にある',
      why: [
        '交点では $y$ の値が同じなので、右辺どうしを等しいと置ける。',
        '底辺を共有する三角形は、高さが等しければ面積が等しい。高さが一定の点の集まりは平行線で、底辺の両側に1本ずつある。',
      ],
      figure: plot({
        x: [-4, 5],
        y: [-1, 12],
        parabolas: [{ a: 0.5 }],
        lines: [{ m: 1, n: 4 }, { m: 1, n: 0, dashed: true }, { m: 1, n: 8, dashed: true }],
        points: [{ at: [-2, 2], label: 'A', place: 'w' }, { at: [4, 8], label: 'B' }],
        originRight: true,
        alt: '直線 AB の両側に等しい距離の平行線がある図',
      }),
      ng: '原点側の平行線1本だけを調べる',
      ok: '上側と下側の2本を調べる',
    },
  ],
  examples: [
    {
      title: '変域と定数',
      difficulty: 2,
      prompt: '関数 $y = ax^2$ で $-3 \\leqq x \\leqq 2$ のとき $0 \\leqq y \\leqq 18$ である。$a$ を求めよ。',
      steps: [
        '$y$ が $0$ 以上なのでグラフは上に開く。$a > 0$。',
        '$x$ の範囲は $0$ をまたぐので、最小値は $0$。',
        '$0$ から遠い端は $x = -3$。ここで最大になる。',
        '$9a = 18$ より $a = 2$。$a > 0$ に合う。',
      ],
    },
    {
      title: '交点と三角形の面積',
      difficulty: 2,
      prompt: '放物線 $y = x^2$ と直線 $y = x + 6$ の交点を $A, B$ とする。原点を $O$ として $△OAB$ の面積を求めよ。',
      steps: [
        '$x^2 = x + 6$ より $(x-3)(x+2) = 0$。$x = -2, 3$。',
        '交点は $(-2, 4)$ と $(3, 9)$。',
        '直線の切片は $6$。$y$ 軸で2つの三角形に分ける。',
        '面積 $= \\frac{1}{2} \\times 6 \\times (2 + 3) = 15$。',
      ],
    },
  ],
  generators: [
    {
      id: 'range',
      title: '変域',
      level: 'practice',
      difficulty: 1,
      drill: 'functions-quick:quad-range',
      make: (rng) => {
        const [n, d] = pick(A, rng);
        const p = -range(rng, 1, 4) * (d > 1 ? d : 1);
        const q = range(rng, 1, 3) * (d > 1 ? d : 1);
        const far = Math.abs(p) >= q ? p : q;
        const edge = frac(n * far * far, d);
        const zero = frac(0, 1);
        const [lo, hi] = n > 0 ? [zero, edge] : [edge, zero];
        return {
          prompt: `関数 $y = ${coef(n, d)}x^2$ で $${p} \\leqq x \\leqq ${q}$ のとき、$y$ の変域を求めよ。`,
          fields: [val('最小値', lo), val('最大値', hi)],
          hints: ['$x$ の範囲は $0$ をまたぐ。', `$0$ から遠い端は $x = ${far}$。`],
          solution: [
            `$0$ をまたぐので、$y$ の${n > 0 ? '最小' : '最大'}値は $0$。`,
            `$x = ${far}$ のとき $y = ${coef(n, d)}${coef(n, d) === '' || coef(n, d) === '-' ? '' : '\\times '}${far < 0 ? sgn(far) : far}^2 = ${tex(edge)}$。`,
            `よって $${tex(lo)} \\leqq y \\leqq ${tex(hi)}$（最小値は $${tex(lo)}$、最大値は $${tex(hi)}$）`,
          ],
          params: { n, d, p, q },
        };
      },
    },
    {
      id: 'roc',
      title: '変化の割合',
      level: 'practice',
      difficulty: 1,
      drill: 'functions-quick:quad-roc',
      make: (rng) => {
        const [n, d] = pick(A, rng);
        const p = range(rng, -6, 3);
        const q = p + range(rng, 1, 5);
        return {
          prompt: `関数 $y = ${coef(n, d)}x^2$ で、$x$ が $${p}$ から $${q}$ まで増加するときの変化の割合を求めよ。`,
          fields: [val('変化の割合', frac(n * (p + q), d))],
          hints: ['変化の割合は $a(p+q)$。', '$x = p$ と $x = q$ の $y$ の値を出し、「$y$ の増加量 $\\div$ $x$ の増加量」で確かめてもよい。'],
          solution: [
            `$a(p+q)$ に代入する。$a(p+q) = ${coef(n, d) === '' ? `${p} + ${sgn(q)}` : `${coef(n, d) === '-' ? '(-1)' : coef(n, d)} \\times (${p} + ${sgn(q)})`}$`,
            `計算して、変化の割合は $${tex(frac(n * (p + q), d))}$`,
          ],
          params: { n, d, p, q },
        };
      },
    },
    {
      id: 'intersect',
      title: '放物線と直線の交点',
      level: 'practice',
      difficulty: 2,
      drill: 'functions-quick:parabola-line-intersect',
      make: (rng) => {
        let r = 0;
        let s = 0;
        while (r + s === 0 || r === s || r === 0 || s === 0) {
          r = range(rng, -5, -1);
          s = range(rng, 1, 6);
        }
        const m = r + s;
        const k = -r * s;
        return {
          prompt: `放物線 $y = x^2$ と直線 $y = ${linear(m, k)}$ の交点の $x$ 座標をすべて求めよ。`,
          fields: [set('x =', [r, s])],
          hints: ['$y$ を消して $x^2 = $（直線の右辺）と置く。', '右辺を左に移して2次方程式を解く。解は2つ。'],
          solution: [
            `$x^2 = ${linear(m, k)}$`,
            `$x^2 ${term(-m, 'x')} - ${k} = 0$`,
            `$(x + ${-r})(x - ${s}) = 0$ より $x = ${r}, ${s}$`,
          ],
          params: { m, k },
        };
      },
    },
    {
      id: 'range-reverse',
      title: '変域から定数を決める',
      level: 'applied',
      difficulty: 2,
      drill: 'functions-quick:quad-range',
      make: (rng) => {
        const a = pick([1, 2, 3, -1, -2, -3], rng);
        const p = -range(rng, 1, 3);
        const q = -p + range(rng, 1, 3);
        const edge = a * q * q;
        const bound = a > 0 ? `0 \\leqq y \\leqq ${edge}` : `${edge} \\leqq y \\leqq 0`;
        return {
          prompt: `関数 $y = ax^2$ で $${p} \\leqq x \\leqq ${q}$ のとき、$y$ の変域が $${bound}$ である。定数 $a$ を求めよ。`,
          fields: [val('a =', a)],
          hints: ['まず $a$ の符号を決める。', `$0$ から遠い端は $x = ${q}$。`],
          solution: [
            `$y$ の変域から $a ${a > 0 ? '>' : '<'} 0$。`,
            `$x = ${q}$ で $y = ${edge}$ になるので $${q * q}a = ${edge}$。`,
            `$a = ${a}$`,
          ],
          params: { p, q, edge },
        };
      },
    },
    {
      id: 'area',
      title: '放物線と直線でできる三角形',
      level: 'applied',
      difficulty: 2,
      drill: 'functions-quick:parabola-line-intersect',
      make: (rng) => {
        const r = -range(rng, 1, 4);
        let s = range(rng, 1, 5);
        if (s === -r) s += 1;
        const [n, d] = pick([[1, 1], [1, 2], [2, 1]] as const, rng);
        // y = a x² と 2点 x=r,s を通る直線
        const m = frac(n * (r + s), d);
        const k = frac(-n * r * s, d);
        const area = frac(-n * r * s * (s - r), 2 * d);
        const lineTex = d === 1 ? linear(n * (r + s), -n * r * s) : `${m.p === 0 ? '' : m.d === 1 ? `${m.p === 1 ? '' : m.p === -1 ? '-' : m.p}x + ` : `${m.p < 0 ? '-' : ''}\\frac{${Math.abs(m.p)}}{${m.d}}x + `}${k.d === 1 ? k.p : `\\frac{${k.p}}{${k.d}}`}`;
        return {
          prompt: `放物線 $y = ${coef(n, d)}x^2$ と直線 $y = ${lineTex}$ の交点を $A, B$ とする。原点を $O$ とするとき、$△OAB$ の面積を求めよ。`,
          fields: [val('面積', area)],
          hints: ['まず交点の $x$ 座標を求める。', '直線の切片を使い、$y$ 軸で三角形を2つに分ける。'],
          solution: [
            `連立して $x$ を解くと $x = ${r}, ${s}$。`,
            `切片は $${k.d === 1 ? k.p : `\\frac{${k.p}}{${k.d}}`}$。これを共通の底辺にする。`,
            `$x$ 座標の横幅は $${s - r}$ なので、面積 $= ${times('\\frac{1}{2}', tex(k), s - r)} = ${tex(area)}$`,
            `よって $△OAB$ の面積は $${tex(area)}$`,
          ],
          params: { n, d, r, s },
        };
      },
    },
    {
      id: 'equal-area',
      title: '等積変形',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        // y = x² と y = m x + k (交点 r, s)。△PAB = △OAB となる P の x 座標
        let r = 0;
        let s = 0;
        while (r + s === 0) {
          r = -range(rng, 1, 4);
          s = range(rng, 1, 5);
        }
        const m = r + s;
        const k = -r * s;
        // 下側: x² = m x → x = m（x=0 は O）。上側: x² = m x + 2k
        const disc = m * m + 8 * k;
        const root1 = surd(m, 1, disc, 2);
        const root2 = surd(m, -1, disc, 2);
        return {
          prompt: `放物線 $y = x^2$ と直線 $y = ${linear(m, k)}$ の交点を $A, B$ とする。放物線上の原点 $O$ と異なる点 $P$ で $△PAB = △OAB$ となるものの $x$ 座標をすべて求めよ。`,
          fields: [set('x =', [m, root1, root2])],
          hints: ['$AB$ に平行な直線は2本考える。', `下側は原点を通る $y = ${linear(m, 0)}$、上側は $y = ${linear(m, 2 * k)}$。`],
          solution: [
            `下側の平行線: $x^2 = ${linear(m, 0)}$ より $x = 0, ${m}$。$O$ を除いて $x = ${m}$。`,
            `上側の平行線の切片は $${k} \\times 2 = ${2 * k}$。$x^2 = ${linear(m, 2 * k)}$ より $x = ${texSet([root1, root2])}$`,
            `よって $x = ${m},\\ ${tex(root1)},\\ ${tex(root2)}$`,
          ],
          params: { m, k },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-range',
      title: '変域（下に開く放物線）',
      level: 'practice',
      difficulty: 2,
      prompt: '関数 $y = -\\frac{1}{3}x^2$ で $-6 \\leqq x \\leqq 3$ のとき、$y$ の変域を求めよ。',
      fields: [val('最小値', -12), val('最大値', 0)],
      hints: ['$a < 0$ なので $0$ が最大値になる。', '定義域が $0$ をまたぐ。両端のうち、軸から遠い方で最小になる。'],
      solution: ['$x = -6$ で $y = -12$、$x = 0$ で $y = 0$。', '$-12 \\leqq y \\leqq 0$', 'よって最小値は $-12$、最大値は $0$'],
      params: {},
    },
    {
      id: 'b-area',
      title: '交点と面積（分数の切片）',
      level: 'applied',
      difficulty: 2,
      prompt: '放物線 $y = \\frac{1}{2}x^2$ と直線 $y = \\frac{1}{2}x + 3$ の交点を $P, Q$ とする。原点を $O$ として $△OPQ$ の面積を求めよ。',
      fields: [val('面積', frac(15, 2))],
      hints: ['両辺を2倍すると $x^2 - x - 6 = 0$。', '直線の $y$ 切片で $△OPQ$ を2つの三角形に分ける。'],
      solution: ['$x = -2, 3$。切片は $3$。', '$\\frac{1}{2} \\times 3 \\times (2 + 3) = \\frac{15}{2}$'],
      params: {},
    },
    {
      id: 'b-moving',
      title: '放物線上の点と面積',
      level: 'applied',
      difficulty: 3,
      prompt: '放物線 $y = \\frac{1}{2}x^2$ 上に $x$ 座標が $-2$ の点 $A$ と $4$ の点 $B$ をとる。$-2 < t < 4$ とし、$x$ 座標が $t$ の放物線上の点を $P$ とする。$△PAB$ の面積が $△OAB$ の面積の $\\frac{3}{4}$ になる $t$ をすべて求めよ。',
      figure: plot({
        x: [-4, 5],
        y: [-1, 10],
        parabolas: [{ a: 0.5 }],
        lines: [{ m: 1, n: 4 }],
        points: [{ at: [-2, 2], label: 'A', place: 'w' }, { at: [4, 8], label: 'B' }],
        alt: '放物線と直線 AB',
      }),
      fields: [set('t =', [surd(1, 1, 3), surd(1, -1, 3)])],
      hints: ['$P$ を通る $y$ 軸に平行な線で $△PAB$ を分ける。', '直線 $AB$ は $y = x + 4$。'],
      solution: [
        '直線 $AB$ は $y = x + 4$。$△OAB = \\frac{1}{2} \\times 4 \\times 6 = 12$。',
        '$△PAB = \\frac{1}{2} \\times (t + 4 - \\frac{1}{2}t^2) \\times 6 = 9$',
        '$t^2 - 2t - 2 = 0$ より $t = 1 \\pm \\sqrt{3}$。どちらも $-2 < t < 4$ を満たす。',
      ],
      params: {},
    },
    {
      id: 'b-linear-match',
      title: '1次関数と変域が一致',
      level: 'applied',
      difficulty: 2,
      prompt: '関数 $y = \\frac{1}{3}x^2$（$-3 \\leqq x \\leqq 6$）と $y = ax + b$（$a < 0$、$-3 \\leqq x \\leqq 6$）の $y$ の変域が一致する。$a, b$ を求めよ。',
      fields: [val('a =', frac(-4, 3)), val('b =', 8)],
      hints: ['放物線の変域は $0 \\leqq y \\leqq 12$。', '右下がりの直線は左上と右下を結ぶ。'],
      solution: ['変域は $0 \\leqq y \\leqq 12$。', '$(-3, 12)$ と $(6, 0)$ を通る。', '$a = -\\frac{4}{3}$、$b = 8$'],
      params: {},
    },
  ],
};

export default unit;
