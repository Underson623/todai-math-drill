import type { UnitDef } from '../types';
import { choice, frac, nonZero, pick, plot, quad, range, set, term, val } from '../lib';

const square = (p: number) => (p === 0 ? 'x^2' : `(x ${term(-p, '')})^2`);
const vertexForm = (a: number, p: number, q: number) =>
  `${a === 1 ? '' : a === -1 ? '-' : a}${square(p)}${term(q, '')}`;

/** x∈[-2,6], y∈[-3,6] の座標平面に y=(x−2)²−1 の曲線を重ねる */
function shifted(svg: string): string {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const x = -0.6 + (5.2 * i) / 40;
    const y = (x - 2) ** 2 - 1;
    if (y > 6) continue;
    const sx = 14 + ((x + 2) / 8) * 212;
    const sy = 166 - ((y + 3) / 9) * 152;
    pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
  }
  return svg.replace('</svg>', `<polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`);
}

const unit: UnitDef = {
  id: 'math1-quadratic',
  phase: 'phase1',
  order: 15,
  title: '数I 2次関数',
  summary: '平方完成と頂点、定義域のある最大・最小、2次不等式、式の決定',
  drill: ['functions-quick:quad-range', 'quadratic-eq:discriminant'],
  lessons: [
    {
      title: '平方完成で頂点が見える',
      formula: '$y = a(x-p)^2 + q$ の頂点は $(p, q)$、軸は $x = p$',
      why: [
        '$(x-p)^2$ は $x = p$ で最小の $0$ になる。だから $a > 0$ ならそこで $y$ が最小の $q$。',
        '$x^2 - 2px = (x-p)^2 - p^2$。$x$ の係数の半分を作り、増えた分を引く。',
      ],
      figure: shifted(plot({
        x: [-2, 6],
        y: [-3, 6],
        parabolas: [],
        points: [{ at: [2, -1], label: '頂点(2,-1)', place: 's' }, { at: [0, 3] }, { at: [4, 3] }, { at: [1, 0] }, { at: [3, 0] }],
        alt: 'y=(x-2)^2-1 の頂点と対称な点',
      })),
      ng: '$y = (x-2)^2 - 1$ の頂点を $(-2, -1)$ とする',
      ok: 'かっこの中が $0$ になる $x$ が軸。頂点は $(2, -1)$',
    },
    {
      title: '最大・最小は軸と定義域の位置関係',
      formula: '下に凸なら、軸が定義域内なら最小は頂点。最大は軸から遠い端',
      why: ['放物線は軸について対称で、軸から離れるほど値が大きくなる。'],
      ng: '定義域の両端の値だけで最小値を決める',
      ok: '軸が定義域に入るかを最初に調べる',
    },
    {
      title: '2次不等式はグラフの上下',
      formula: '$\\alpha < \\beta$ のとき $(x-\\alpha)(x-\\beta) < 0 \\Leftrightarrow \\alpha < x < \\beta$、$> 0$ は外側',
      why: ['下に凸の放物線が $x$ 軸より下にあるのは、2つの交点の間だけ。'],
      ng: '$(x-1)(x-3) > 0$ の答えを $x > 1, x > 3$ とする',
      ok: '$x < 1$ または $3 < x$',
    },
  ],
  examples: [
    {
      title: '平方完成',
      difficulty: 2,
      prompt: '$y = 2x^2 - 8x + 3$ の頂点を求めよ。',
      steps: ['$2(x^2 - 4x) + 3$', '$= 2\\{(x-2)^2 - 4\\} + 3$', '$= 2(x-2)^2 - 5$', '頂点は $(2, -5)$'],
    },
    {
      title: '定義域のある最大・最小',
      difficulty: 3,
      prompt: '$y = x^2 - 4x + 1$（$0 \\leqq x \\leqq 5$）の最大値と最小値を求めよ。',
      steps: ['$y = (x-2)^2 - 3$。軸 $x = 2$ は定義域内。', '最小値は頂点の $-3$。', '軸から遠い端は $x = 5$。最大値は $6$。'],
    },
  ],
  generators: [
    {
      id: 'vertex',
      title: '頂点を求める',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const a = pick([1, 1, 2, -1, -2, 3], rng);
        const p = nonZero(rng, -5, 5);
        const q = range(rng, -9, 9);
        return {
          prompt: `$y = ${quad(a, -2 * a * p, a * p * p + q)}$ のグラフの頂点を求めよ。`,
          fields: [val('x =', p), val('y =', q)],
          hints: ['平方完成する。', '$y = a(x-p)^2 + q$ の頂点は $(p, q)$。かっこの中の符号に注意。'],
          solution: [`$y = ${vertexForm(a, p, q)}$`, `頂点は $(${p}, ${q})$`],
          params: { a, b: -2 * a * p, c: a * p * p + q },
        };
      },
    },
    {
      id: 'inequality',
      title: '2次不等式',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const r = range(rng, -8, 6);
        const s = r + range(rng, 1, 8);
        const less = rng() < 0.5;
        return {
          prompt: `$${quad(1, -(r + s), r * s)} ${less ? '<' : '>'} 0$ を解け。`,
          fields: [set('境目の x', [r, s]), choice('範囲', ['2数の間', '2数の外側'], less ? '2数の間' : '2数の外側')],
          hints: ['まず $= 0$ の解を求める。', 'グラフをかき、$x$ 軸より上か下かで範囲を読む。'],
          solution: [
            `境目は $x = ${r}, ${s}$`,
            less ? `$${r} < x < ${s}$` : `$x < ${r}$ または $${s} < x$`,
            `よって境目は $x = ${r}, ${s}$、範囲は「${less ? '2数の間' : '2数の外側'}」`,
          ],
          params: { b: -(r + s), c: r * s, less: less ? 1 : 0 },
        };
      },
    },
    {
      id: 'min-max',
      title: '最大値・最小値（実数全体）',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const a = pick([1, 2, -1, -2, 3, -3], rng);
        const p = nonZero(rng, -4, 4);
        const q = range(rng, -9, 9);
        return {
          prompt: `$y = ${quad(a, -2 * a * p, a * p * p + q)}$ の${a > 0 ? '最小値' : '最大値'}を求めよ。`,
          fields: [val(a > 0 ? '最小値' : '最大値', q)],
          hints: ['頂点の $y$ 座標。', '$x^2$ の係数が正なら最小値、負なら最大値をもつ。'],
          solution: [`平方完成すると $y = ${vertexForm(a, p, q)}$`, `$x = ${p}$ のとき、${a > 0 ? '最小値' : '最大値'}は $${q}$`],
          params: { a, b: -2 * a * p, c: a * p * p + q },
        };
      },
    },
    {
      id: 'interval',
      title: '定義域のある最大・最小',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = pick([1, -1, 2, -2], rng);
        const p = range(rng, -3, 3);
        const q = range(rng, -6, 6);
        const lo = p - range(rng, -1, 4);
        const hi = lo + range(rng, 2, 6);
        const f = (x: number) => a * (x - p) ** 2 + q;
        const values = [f(lo), f(hi), ...(lo <= p && p <= hi ? [q] : [])];
        return {
          prompt: `$y = ${quad(a, -2 * a * p, a * p * p + q)}$（$${lo} \\leqq x \\leqq ${hi}$）の最大値と最小値を求めよ。`,
          fields: [val('最大値', Math.max(...values)), val('最小値', Math.min(...values))],
          hints: ['平方完成して、軸が定義域に入るか調べる。', '頂点と両端の値を比べる。'],
          solution: [`$y = ${vertexForm(a, p, q)}$`, `軸は $x = ${p}$。定義域 $${lo} \\leqq x \\leqq ${hi}$ との位置を比べる。`, `端と頂点（定義域内なら）の値を比べて、最大値 $${Math.max(...values)}$、最小値 $${Math.min(...values)}$`],
          params: { a, b: -2 * a * p, c: a * p * p + q, lo, hi },
        };
      },
    },
    {
      id: 'determine',
      title: '3点から式を決める',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -3, 3);
        const b = range(rng, -5, 5);
        const c = range(rng, -6, 6);
        const x1 = range(rng, -3, -1);
        const x3 = range(rng, 1, 3);
        const f = (x: number) => a * x * x + b * x + c;
        return {
          prompt: `2次関数 $y = ax^2 + bx + c$ のグラフが3点 $(${x1}, ${f(x1)})$、$(0, ${c})$、$(${x3}, ${f(x3)})$ を通る。$a, b, c$ を求めよ。`,
          fields: [val('a =', a), val('b =', b), val('c =', c)],
          hints: ['$x = 0$ の点から $c$ が分かる。', '残りの2点を代入し、$a$ と $b$ の連立方程式にする。'],
          solution: [
            `点 $(0, ${c})$ より $c = ${c}$`,
            `残り2点を代入し、$x$ 座標で割って整理すると $${x1 === -1 ? '-' : x1}a + b = ${a * x1 + b}$、$${x3 === 1 ? '' : x3}a + b = ${a * x3 + b}$`,
            `2式を解いて $a = ${a}$、$b = ${b}$`,
            `よって $a = ${a}$、$b = ${b}$、$c = ${c}$`,
          ],
          params: { x1, y1: f(x1), y2: c, x3, y3: f(x3) },
        };
      },
    },
    {
      id: 'parameter',
      title: '最小値から定数を決める',
      level: 'applied',
      difficulty: 3,
      make: (rng) => {
        const p = range(rng, 1, 4);
        const hiIn = p + range(rng, 1, 3);
        const lo = p - range(rng, 1, 3);
        const min = range(rng, -8, 8);
        const k = min + p * p;
        return {
          prompt: `$y = x^2 ${term(-2 * p, 'x')} + k$（$${lo} \\leqq x \\leqq ${hiIn}$）の最小値が $${min}$ であるとき、定数 $k$ と最大値を求めよ。`,
          fields: [val('k =', k), val('最大値', Math.max((lo - p) ** 2, (hiIn - p) ** 2) + min)],
          hints: ['軸は定義域の中にある。', '下に凸なので、最小は頂点、最大は軸から遠い方の端。'],
          solution: [
            `$y = ${square(p)} + k - ${p * p}$`,
            `軸は定義域内なので、最小値 $k - ${p * p} = ${min}$ より $k = ${k}$`,
            `最大は軸から遠い端 $x = ${p - lo > hiIn - p ? lo : hiIn}$ でとる。`,
            `よって $k = ${k}$、最大値は $${Math.max((lo - p) ** 2, (hiIn - p) ** 2) + min}$`,
          ],
          params: { p, lo, hi: hiIn, min },
        };
      },
    },
    {
      id: 'always-positive',
      title: 'つねに正となる条件',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const h = range(rng, 1, 7);
        const shift = range(rng, -5, 5);
        // x² − 2hx + k + shift > 0 ⇔ k > h² − shift
        const bound = h * h - shift;
        return {
          prompt: `すべての実数 $x$ で $x^2 ${term(-2 * h, 'x')} + k ${term(shift, '')} > 0$ となる定数 $k$ の範囲は $k > $ □ である。□ を求めよ。`,
          fields: [val('□', bound)],
          hints: ['グラフが $x$ 軸より上にある条件。頂点の $y$ 座標を調べる。', '平方完成した定数の部分が正であればよい。'],
          solution: [`頂点の $y$ 座標は $k ${term(shift, '')} - ${h * h}$`, `これが正: $k > ${bound}$`],
          params: { h, shift },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-shift',
      title: '平行移動',
      level: 'practice',
      difficulty: 2,
      prompt: '$y = x^2$ のグラフを $x$ 軸方向に $3$、$y$ 軸方向に $-2$ 平行移動した式を $y = x^2 + bx + c$ とする。$b, c$ を求めよ。',
      fields: [val('b =', -6), val('c =', 7)],
      hints: ['$y = (x-3)^2 - 2$', '$x$ 軸方向に $p$ の移動は、$x$ を $x - p$ に置きかえる。'],
      solution: ['$x$ を $x - 3$ に置きかえて $-2$ を加えると $y = (x-3)^2 - 2$', '展開して $x^2 - 6x + 7$ なので $b = -6$、$c = 7$'],
      params: {},
    },
    {
      id: 'b-fraction-vertex',
      title: '分数の頂点',
      level: 'applied',
      difficulty: 2,
      prompt: '$y = x^2 + 3x + 1$ の最小値を求めよ。',
      fields: [val('最小値', frac(-5, 4))],
      hints: ['$(x + \\frac{3}{2})^2$ を作る。', '$x$ の係数 $3$ の半分の2乗を足して引く。'],
      solution: ['$x^2 + 3x + 1 = (x+\\frac{3}{2})^2 - \\frac{9}{4} + 1$', '$= (x+\\frac{3}{2})^2 - \\frac{5}{4}$ なので、最小値は $-\\frac{5}{4}$'],
      params: {},
    },
    {
      id: 'b-product',
      title: '長方形の面積の最大',
      level: 'applied',
      difficulty: 2,
      prompt: '周の長さが $20$ cm の長方形の面積の最大値を求めよ。',
      fields: [val('最大値', 25, 'cm²')],
      hints: ['縦を $x$ とすると横は $10 - x$。', '面積を $x$ の2次式にして平方完成する。$x$ の範囲も確かめる。'],
      solution: ['縦を $x$ cm とすると横は $10 - x$ cm（$0 < x < 10$）。', '$S = x(10-x) = -(x-5)^2 + 25$', '$x = 5$ は範囲内なので、最大値は $25$ cm$^2$'],
      params: {},
    },
    {
      id: 'b-moving-axis',
      title: '軸が動くときの最小値',
      level: 'applied',
      difficulty: 3,
      prompt: '$y = x^2 - 2ax + 3$（$0 \\leqq x \\leqq 2$、$a > 2$）の最小値を $a$ で表すと $\\Box - \\Box a$ の形になる。定数項と $a$ の係数の絶対値を求めよ。',
      fields: [val('定数項', 7), val('a の係数の絶対値', 4)],
      hints: ['軸 $x = a$ は定義域より右にある。', '軸より左では減少するので、定義域の右端で最小になる。'],
      solution: ['定義域内では減少するので $x = 2$ で最小。', '$4 - 4a + 3 = 7 - 4a$', 'よって定数項は $7$、$a$ の係数の絶対値は $4$'],
      params: {},
    },
  ],
};

export default unit;
