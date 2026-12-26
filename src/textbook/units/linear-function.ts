import type { UnitDef } from '../types';
import { frac, linear, nonZero, plot, range, surd, tex, val, times } from '../lib';

const unit: UnitDef = {
  id: 'linear-function',
  phase: 'phase0',
  order: 6,
  title: '1次関数',
  summary: '傾きと切片、変域は箱の対角線、交点と面積',
  drill: ['functions-quick:line-two-points'],
  lessons: [
    {
      title: '傾きは「x が1増えるときの y の増え方」',
      formula: '$y = ax + b$。傾き $a = \\frac{y の増加量}{x の増加量}$、$b$ は $x = 0$ のときの $y$',
      why: [
        '$x$ が $1$ 増えると $ax + b$ はちょうど $a$ だけ増える。どこから測っても同じなのでグラフは直線。',
        '2点がわかれば、増加量の比で $a$、片方を代入して $b$ が決まる。',
      ],
      figure: plot({
        x: [-2, 6],
        y: [-1, 8],
        lines: [{ m: 1, n: 1 }],
        points: [{ at: [1, 2], label: '(1,2)', place: 'se' }, { at: [4, 5], label: '(4,5)', place: 'nw' }],
        box: [1, 4, 2, 5],
        alt: '2点を通る直線と増加量の長方形',
      }),
      ng: '傾きを $\\frac{x の増加量}{y の増加量}$ にする',
      ok: '分母が $x$、分子が $y$',
    },
    {
      title: '変域は箱の対角線',
      formula: '$a > 0$ は左下と右上、$a < 0$ は左上と右下を通る',
      why: [
        '$x$ の範囲と $y$ の範囲が作る長方形を考える。直線は途中で折れないので、端から端まで対角線になる。',
      ],
      figure: plot({
        x: [-3, 5],
        y: [-2, 7],
        lines: [{ m: -1, n: 4 }],
        box: [-2, 3, 1, 6],
        points: [{ at: [-2, 6], label: '左上', place: 'ne' }, { at: [3, 1], label: '右下', place: 'sw' }],
        alt: '右下がりの直線は箱の左上と右下を結ぶ',
      }),
      ng: '$a < 0$ なのに $x$ の小さい端と $y$ の小さい端を組にする',
      ok: '傾きの符号を先に確認してから2点を決める',
    },
    {
      title: '交点は連立方程式の解',
      formula: '2直線の交点は、2つの式を同時に満たす $(x, y)$',
      why: ['グラフ上の点は式を満たす点の集まり。両方の上にある点は両方の式を満たす。'],
      ng: '$y$ の値を求め忘れて $x$ だけ答える',
      ok: '右辺どうしを等号でつなぎ、$x$ を出して代入する',
    },
  ],
  examples: [
    {
      title: '変域から式を決める',
      difficulty: 2,
      prompt: '$y = ax + b$（$a < 0$）で $-2 \\leqq x \\leqq 3$ のとき $-7 \\leqq y \\leqq 8$ である。$a, b$ を求めよ。',
      steps: ['$a < 0$ なので $(-2, 8)$ と $(3, -7)$ を通る。', '$a = \\frac{-7 - 8}{3 - (-2)} = -3$', '$8 = -3 \\times (-2) + b$ より $b = 2$'],
    },
    {
      title: '2直線と x 軸の三角形',
      difficulty: 2,
      prompt: '$y = 2x + 6$ と $y = -x + 9$ と $x$ 軸で囲まれる三角形の面積を求めよ。',
      steps: ['交点は $2x + 6 = -x + 9$ より $(1, 8)$。', '$x$ 軸との交点は $(-3, 0)$ と $(9, 0)$。', '面積 $= \\frac{1}{2} \\times 12 \\times 8 = 48$'],
    },
  ],
  generators: [
    {
      id: 'two-points',
      title: '2点を通る直線',
      level: 'practice',
      difficulty: 1,
      drill: 'functions-quick:line-two-points',
      make: (rng) => {
        const a = nonZero(rng, -5, 5);
        const b = range(rng, -8, 8);
        const x1 = range(rng, -6, 2);
        const x2 = x1 + range(rng, 1, 5);
        return {
          prompt: `2点 $(${x1},\\ ${a * x1 + b})$、$(${x2},\\ ${a * x2 + b})$ を通る直線 $y = ax + b$ の $a, b$ を求めよ。`,
          fields: [val('a =', a), val('b =', b)],
          hints: ['先に傾き。$y$ の増加量 ÷ $x$ の増加量。', '傾きが出たら、どちらか1点を代入して切片を求める。'],
          solution: [
            x2 - x1 === 1
              ? `$x$ が $1$ 増えるときの $y$ の増加量が傾きなので、$a = ${a}$`
              : `傾き $a = \\frac{${a * (x2 - x1)}}{${x2 - x1}} = ${a}$`,
            `点 $(${x1},\\ ${a * x1 + b})$ を代入すると $${a * x1 + b} = ${a * x1} + b$`,
            `よって $a = ${a}$、$b = ${b}$`,
          ],
          params: { x1, y1: a * x1 + b, x2, y2: a * x2 + b },
        };
      },
    },
    {
      id: 'domain',
      title: '1次関数の変域',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const a = nonZero(rng, -5, 5);
        const b = range(rng, -8, 8);
        const p = range(rng, -6, 2);
        const q = p + range(rng, 2, 7);
        const lo = Math.min(a * p + b, a * q + b);
        const hi = Math.max(a * p + b, a * q + b);
        return {
          prompt: `$y = ${linear(a, b)}$ で $${p} \\leqq x \\leqq ${q}$ のとき、$y$ の変域を求めよ。`,
          fields: [val('最小値', lo), val('最大値', hi)],
          hints: ['両端の値を計算し、小さい順に並べる。', '傾きが負なら、$x$ が大きいほど $y$ は小さくなる。'],
          solution: [`$x = ${p}$ で $${a * p + b}$、$x = ${q}$ で $${a * q + b}$`, `よって $${lo} \\leqq y \\leqq ${hi}$（最小値は $${lo}$、最大値は $${hi}$）`],
          params: { a, b, p, q },
        };
      },
    },
    {
      id: 'meet',
      title: '2直線の交点',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const x = range(rng, -5, 6);
        const y = range(rng, -6, 9);
        const a = nonZero(rng, -4, 4);
        let c = nonZero(rng, -4, 4);
        if (c === a) c = -a;
        const b = y - a * x;
        const d = y - c * x;
        return {
          prompt: `2直線 $y = ${linear(a, b)}$ と $y = ${linear(c, d)}$ の交点の座標を求めよ。`,
          fields: [val('x =', x), val('y =', y)],
          hints: ['右辺どうしを等しいと置く。', '$x$ が出たら、どちらかの式に代入して $y$ も求める。'],
          solution: [
            `$${linear(a, b)} = ${linear(c, d)}$`,
            a - c === 1
              ? `移項して $x = ${x}$`
              : d === b
                ? '移項して $x = 0$'
                : `移項して $${a - c === -1 ? '-' : a - c}x = ${d - b}$ より $x = ${x}$`,
            `代入して $y = ${y}$`,
            `よって交点は $x = ${x}$、$y = ${y}$`,
          ],
          params: { a, b, c, d },
        };
      },
    },
    {
      id: 'domain-reverse',
      title: '変域から定数を決める',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -5, 5);
        const b = range(rng, -8, 8);
        const p = range(rng, -6, 1);
        const q = p + range(rng, 2, 6);
        const lo = Math.min(a * p + b, a * q + b);
        const hi = Math.max(a * p + b, a * q + b);
        return {
          prompt: `$y = ax + b$（$a ${a > 0 ? '>' : '<'} 0$）で $${p} \\leqq x \\leqq ${q}$ のとき $${lo} \\leqq y \\leqq ${hi}$ である。$a, b$ を求めよ。`,
          fields: [val('a =', a), val('b =', b)],
          hints: ['傾きの符号から、通る2点を決める。', '$a > 0$ なら左端で最小、$a < 0$ なら左端で最大。2点から式を決める。'],
          solution: [
            `通る2点は $(${p},\\ ${a * p + b})$ と $(${q},\\ ${a * q + b})$`,
            `傾き $a = \\frac{${a * (q - p)}}{${q - p}} = ${a}$`,
            `点 $(${p},\\ ${a * p + b})$ を代入して $b = ${b}$`,
            `よって $a = ${a}$、$b = ${b}$`,
          ],
          params: { sign: a > 0 ? 1 : -1, p, q, lo, hi },
        };
      },
    },
    {
      id: 'bisector',
      title: '面積を2等分する直線',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const x1 = -range(rng, 1, 7);
        const x2 = range(rng, 1, 7);
        const mid = (x1 + x2) / 2;
        const k = nonZero(rng, -3, 3);
        const px = range(rng, -3, 3);
        const dx = mid - px;
        if (dx === 0) return unit.generators[4]!.make(rng);
        // P を通り中点 M を通る直線
        const py = Math.abs(k) * 2 * Math.abs(dx);
        const slope = frac(-py * 2, x1 + x2 - 2 * px);
        const icept = surd(py * (x1 + x2 - 2 * px) + 2 * py * px, 0, 1, x1 + x2 - 2 * px);
        return {
          prompt: `$P(${px},\\ ${py})$、$A(${x1},\\ 0)$、$B(${x2},\\ 0)$ がある。点 $P$ を通り $△PAB$ の面積を2等分する直線を $y = mx + n$ とする。$m, n$ を求めよ。`,
          fields: [val('m =', slope), val('n =', icept)],
          hints: ['向かいの辺 $AB$ の中点を通ればよい。', '$P$ と $AB$ の中点の2点を通る直線の式を求める。'],
          solution: [
            `$AB$ の中点は $M(${tex(frac(x1 + x2, 2))},\\ 0)$`,
            `傾きは、$y$ の増加量 $${py}$ を $x$ の増加量 $${tex(frac(2 * px - x1 - x2, 2))}$ で割って $m = ${tex(slope)}$`,
            `$P$ を通るので $y = mx + n$ に代入して $n = ${tex(icept)}$`,
            `よって $m = ${tex(slope)}$、$n = ${tex(icept)}$`,
          ],
          params: { px, py, x1, x2 },
        };
      },
    },
    {
      id: 'moving',
      title: '長方形の辺を動く点',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, 3, 8) * 2;
        const b = range(rng, 3, 8) * 2;
        // P: A→B→C→D を毎秒 2。△APD の面積が S になる時刻
        const half = range(rng, 1, a / 2 - 1);
        const s = (b * 2 * half) / 2;
        const t1 = half;
        const t2 = (a + b + (a - 2 * half)) / 2;
        return {
          prompt: `長方形 $ABCD$ は $AB = ${a}$ cm、$BC = ${b}$ cm。点 $P$ は $A$ を出発し、毎秒 $2$ cm で $A → B → C → D$ と動く。$△APD$ の面積が $${s}$ cm$^2$ になるのは出発して何秒後か。すべて求めよ。`,
          fields: [{ type: 'set', label: '秒後', answers: [surd(t1), surd(t2)] }],
          hints: ['$P$ がどの辺にあるかで式が変わる。', '辺 $BC$ の上では面積は一定。'],
          solution: [
            `辺 $AB$ 上: $\\frac{1}{2} \\times ${b} \\times 2t = ${s}$ より $t = ${t1}$`,
            `辺 $BC$ 上: 面積は $${(a * b) / 2}$ cm$^2$ で一定なので、$${s}$ cm$^2$ にはならない。`,
            `辺 $CD$ 上: 残りの道のり $PD = ${2 * a + b} - 2t$ を高さにして $\\frac{1}{2} \\times ${b} \\times (${2 * a + b} - 2t) = ${s}$ より $t = ${t2}$`,
            `よって $t = ${t1}, ${t2}$`,
          ],
          params: { a, b, s },
        };
      },
    },
    {
      id: 'triangle',
      title: '直線で囲まれた三角形',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const m1 = range(rng, 1, 4);
        const m2 = -range(rng, 1, 4);
        const x = range(rng, -3, 3);
        const height = range(rng, 1, 4) * -m1 * m2;
        const n1 = height - m1 * x;
        const n2 = height - m2 * x;
        const area = frac(height * (-height / m2 + height / m1), 2);
        return {
          prompt: `2直線 $y = ${linear(m1, n1)}$、$y = ${linear(m2, n2)}$ と $x$ 軸で囲まれる三角形の面積を求めよ。`,
          fields: [val('面積', area)],
          hints: ['3つの頂点を求める。', '2直線の交点が頂点、$x$ 軸上の2点の間が底辺。高さは交点の $y$ 座標。'],
          solution: [
            `2直線の交点は $(${x},\\ ${height})$`,
            `$x$ 軸との交点は $x = ${x - height / m1}$ と $x = ${x - height / m2}$。底辺は $${height / m1 - height / m2}$`,
            `面積 $= ${times('\\frac{1}{2}', height / m1 - height / m2, height)} = ${tex(area)}$`,
          ],
          params: { m1, n1, m2, n2 },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-line',
      title: '軸と囲む面積',
      level: 'practice',
      difficulty: 2,
      prompt: '2点 $(-1,\\ 6)$、$(3,\\ -2)$ を通る直線と、$x$ 軸・$y$ 軸で囲まれる三角形の面積を求めよ。',
      fields: [val('面積', 4)],
      hints: ['式は $y = -2x + 4$。', '$x$ 切片と $y$ 切片が、直角三角形の2辺の長さになる。'],
      solution: ['切片は $(2, 0)$ と $(0, 4)$', '$\\frac{1}{2} \\times 2 \\times 4 = 4$'],
      params: {},
    },
    {
      id: 'b-bisect',
      title: '中点を通る直線',
      level: 'applied',
      difficulty: 2,
      prompt: '$P(2,\\ 8)$、$A(-2,\\ 0)$、$B(10,\\ 0)$ がある。$P$ を通り $△PAB$ の面積を2等分する直線 $y = mx + n$ を求めよ。',
      fields: [val('m =', -4), val('n =', 16)],
      hints: ['$AB$ の中点を通る。', '$AB$ の中点と $P$ を通る直線の傾きを先に求める。'],
      solution: ['$AB$ の中点は $(4, 0)$', '傾きは $\\frac{8 - 0}{2 - 4} = -4$', '$P$ を通るので $y = -4x + 16$', 'よって $m = -4$、$n = 16$'],
      params: {},
    },
    {
      id: 'b-three-lines',
      title: '三角形ができない条件',
      level: 'applied',
      difficulty: 3,
      prompt: '3直線 $y = x + 1$、$y = -2x + 7$、$y = ax$ が三角形を作らないような $a$ の値をすべて求めよ。',
      fields: [{ type: 'set', label: 'a =', answers: [surd(1), surd(-2), surd(3, 0, 1, 2)] }],
      hints: ['平行になる場合と、3本が1点で交わる場合がある。', 'まず $y = x + 1$ と $y = -2x + 7$ の交点を求める。'],
      solution: ['平行: $a = 1, -2$', '1点で交わる: 2直線の交点 $(2, 3)$ を通るので $a = \\frac{3}{2}$', 'よって $a = 1,\\ -2,\\ \\frac{3}{2}$'],
      params: {},
    },
  ],
};

export default unit;
