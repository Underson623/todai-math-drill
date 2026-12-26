import type { UnitDef } from '../types';
import { geom, paren, pick, quad, range, set, surd, term, texSet, val } from '../lib';

const unit: UnitDef = {
  id: 'quadratic-eq',
  phase: 'phase0',
  order: 4,
  title: '2次方程式',
  summary: '因数分解・平方根・解の公式、文章題への利用',
  drill: [
    'quadratic-eq:factor-roots',
    'quadratic-eq:sqrt-roots',
    'quadratic-eq:coeff-restore',
    'quadratic-eq:discriminant',
  ],
  lessons: [
    {
      title: '積が0なら、どちらかが0',
      formula: '$(x-p)(x-q) = 0$ ならば $x = p$ または $x = q$',
      why: [
        '$0$ でない2つの数をかけても $0$ にはならない。だから積が $0$ なら、少なくとも一方が $0$。',
        'この性質は右辺が $0$ のときだけ使える。まず右辺を $0$ にそろえる。',
      ],
      ng: '$x^2 = 6x$ の両辺を $x$ で割って $x = 6$ だけ（$x = 0$ が消える）',
      ok: '$x^2 - 6x = 0$ → $x(x-6) = 0$ → $x = 0, 6$',
    },
    {
      title: '2乗の形は展開しない',
      formula: '$(x-a)^2 = k$ なら $x - a = \\pm\\sqrt{k}$、よって $x = a \\pm \\sqrt{k}$',
      why: [
        '2乗して $k$ になる数は $\\sqrt{k}$ と $-\\sqrt{k}$ の2つ。$x - a$ をひとかたまりと見る。',
        '面積で考えると、$(x-a)^2 = k$ は面積 $k$ の正方形の1辺が $x - a$（の大きさ）ということ。',
      ],
      figure: geom({
        points: { A: [0, 0], B: [4, 0], C: [4, 4], D: [0, 4] },
        segments: ['AB', 'BC', 'CD', 'DA'],
        hidden: ['A', 'B', 'C', 'D'],
        lengths: [['A', 'B', 'x − a'], ['B', 'C', 'x − a']],
        texts: [{ at: [2, 2], text: '面積 k' }],
        width: 170,
        alt: '1辺が x−a で面積が k の正方形',
      }),
      ng: '$(x-3)^2 = 5$ を展開して遠回りする。$\\pm$ を書き忘れる',
      ok: '$x - 3 = \\pm\\sqrt{5}$ → $x = 3 \\pm \\sqrt{5}$',
    },
    {
      title: '解の公式は平方完成から',
      formula: '$ax^2 + bx + c = 0$ の解は $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$',
      why: [
        '両辺を $a$ で割り、$x$ の係数の半分の2乗を足すと $(x + \\frac{b}{2a})^2 = \\frac{b^2 - 4ac}{4a^2}$ の形になる。',
        'あとは2乗の形と同じ。根号の中 $b^2 - 4ac$ が負なら解はなく、$0$ なら解は1つ。',
      ],
      ng: '$\\frac{6 \\pm 2\\sqrt{5}}{2} = 3 \\pm 2\\sqrt{5}$（片方だけ約分）',
      ok: '分子の両方を割る。$\\frac{6 \\pm 2\\sqrt{5}}{2} = 3 \\pm \\sqrt{5}$',
    },
  ],
  examples: [
    {
      title: '平方完成で解く',
      difficulty: 2,
      prompt: '$x^2 + 4x - 2 = 0$ を解け。',
      steps: [
        '定数項を移項する: $x^2 + 4x = 2$',
        '$x$ の係数 $4$ の半分は $2$。両辺に $2^2$ を足す: $x^2 + 4x + 4 = 6$',
        '$(x+2)^2 = 6$',
        '$x + 2 = \\pm\\sqrt{6}$ より $x = -2 \\pm \\sqrt{6}$',
      ],
    },
    {
      title: '文章題は「解の吟味」まで',
      difficulty: 2,
      prompt: '縦が横より $3$ cm 長く、面積が $40$ cm$^2$ の長方形の横の長さを求めよ。',
      steps: [
        '横を $x$ cm とする（$x > 0$）。縦は $x + 3$ cm。',
        '$x(x+3) = 40$ → $x^2 + 3x - 40 = 0$',
        '$(x+8)(x-5) = 0$ より $x = -8, 5$',
        '$x > 0$ なので $x = 5$。答えは $5$ cm。',
      ],
    },
  ],
  generators: [
    {
      id: 'factor',
      title: '因数分解で解く',
      level: 'practice',
      difficulty: 1,
      drill: 'quadratic-eq:factor-roots',
      make: (rng) => {
        let r = 0;
        let s = 0;
        while (r === s || (r === 0 && s === 0)) {
          r = range(rng, -9, 9);
          s = range(rng, -9, 9);
        }
        const b = -(r + s);
        const c = r * s;
        return {
          prompt: `$${quad(1, b, c)} = 0$ を解け。`,
          fields: [set('x =', [r, s])],
          hints: [`かけて $${c}$、足して $${b}$ になる2数を探す。`, '因数分解したら「どちらかの因数が $0$」として2つの解を出す。'],
          solution: [`$${paren(-r)}${paren(-s)} = 0$`, `$x = ${r}, ${s}$`],
          params: { b, c },
        };
      },
    },
    {
      id: 'square-form',
      title: '(x−a)²=k の形',
      level: 'practice',
      difficulty: 1,
      drill: 'quadratic-eq:sqrt-roots',
      make: (rng) => {
        const a = range(rng, -6, 6);
        const k = pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 18, 20, 27, 9, 16], rng);
        const m = pick([1, 1, 2, 3], rng);
        const answers = [surd(a, 1, k), surd(a, -1, k)];
        const sq = a === 0 ? 'x^2' : `(x ${term(-a, '')})^2`;
        return {
          prompt: `$${m === 1 ? '' : m}${sq} = ${m * k}$ を解け。`,
          fields: [set('x =', answers)],
          hints: [m === 1 ? '展開せず、2乗をはずす。' : `まず両辺を $${m}$ で割る。`, '$X^2 = k$ なら $X = \\pm \\sqrt{k}$。負の方の解を忘れない。'],
          solution: [`$${sq} = ${k}$`, `$x = ${texSet(answers)}$`],
          params: { a, m, rhs: m * k },
        };
      },
    },
    {
      id: 'formula',
      title: '解の公式',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        let a = 1;
        let b = 0;
        let c = 0;
        let disc = 0;
        do {
          a = pick([1, 1, 2, 3], rng);
          b = range(rng, -8, 8);
          c = range(rng, -6, 6);
          disc = b * b - 4 * a * c;
        } while (c === 0 || disc <= 0 || Number.isInteger(Math.sqrt(disc)) || gcdAll(a, b, c) !== 1);
        const answers = [surd(-b, 1, disc, 2 * a), surd(-b, -1, disc, 2 * a)];
        return {
          prompt: `$${quad(a, b, c)} = 0$ を解け。`,
          fields: [set('x =', answers)],
          hints: ['左辺は整数の範囲で因数分解できない。解の公式か平方完成を使う。', '$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$。$a, b, c$ の符号ごと代入する。'],
          solution: [
            `$a = ${a},\\ b = ${b},\\ c = ${c}$`,
            `$b^2 - 4ac = ${disc}$`,
            `$x = ${texSet(answers)}$`,
          ],
          params: { a, b, c },
        };
      },
    },
    {
      id: 'coefficients',
      title: '解から係数を決める',
      level: 'applied',
      difficulty: 2,
      drill: 'quadratic-eq:coeff-restore',
      make: (rng) => {
        const r = range(rng, -8, -1);
        const s = range(rng, 1, 8);
        return {
          prompt: `2次方程式 $x^2 + ax + b = 0$ の解が $x = ${r}, ${s}$ であるとき、定数 $a, b$ を求めよ。`,
          fields: [val('a =', -(r + s)), val('b =', r * s)],
          hints: ['解がわかれば、左辺を因数分解した形で書ける。', '解が $r, s$ の方程式は $(x - r)(x - s) = 0$。展開して係数を比べる。'],
          solution: [`$(x + ${-r})(x - ${s}) = 0$ を展開して係数を比べる。`, `$a = ${-(r + s)},\\ b = ${r * s}$`],
          params: { r, s },
        };
      },
    },
    {
      id: 'rectangle',
      title: '面積の文章題',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const x = range(rng, 3, 12);
        const d = range(rng, 2, 8);
        const s = x * (x + d);
        return {
          prompt: `縦が横より $${d}$ cm 長く、面積が $${s}$ cm$^2$ の長方形がある。横の長さを求めよ。`,
          fields: [val('横', x, 'cm')],
          hints: ['横を $x$ cm として、縦を $x$ で表す。', '長さは正。'],
          solution: [
            `$x(x + ${d}) = ${s}$`,
            `$x^2 + ${d}x - ${s} = 0$`,
            `$(x - ${x})(x + ${x + d}) = 0$。$x > 0$ より $x = ${x}$`,
          ],
          params: { d, s },
        };
      },
    },
    {
      id: 'path',
      title: '通路の幅（解の吟味）',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        let w = 0;
        let h = 0;
        let x = 0;
        do {
          h = range(rng, 8, 20);
          w = h + range(rng, 2, 12);
          x = range(rng, 1, 4);
        } while (x >= h / 2);
        const rest = (w - x) * (h - x);
        return {
          prompt: `縦 $${h}$ m、横 $${w}$ m の長方形の土地に、縦と横に同じ幅の通路を1本ずつ直角に交わるように作る。残りの面積が $${rest}$ m$^2$ になるとき、通路の幅を求めよ。`,
          fields: [val('幅', x, 'm')],
          hints: ['通路を端に寄せると、残りは1つの長方形になる。', `幅は $0$ より大きく $${h}$ より小さい。`],
          solution: [
            `幅を $x$ m とすると $(${h} - x)(${w} - x) = ${rest}$`,
            `$x^2 - ${h + w}x + ${h * w - rest} = 0$`,
            `$x = ${x}, ${h + w - x}$。$x < ${h}$ より $x = ${x}$`,
          ],
          params: { h, w, rest },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-zero-root',
      title: '0を解にもつ方程式',
      level: 'practice',
      difficulty: 1,
      prompt: '$4x^2 = 12x$ を解け。',
      fields: [set('x =', [0, 3])],
      hints: ['$x$ で割らない。移項して $x$ でくくる。', '$4x^2 - 12x = 0$ を $4x$ でくくる。解は2つある。'],
      solution: ['$4x^2 - 12x = 0$', '$4x(x-3) = 0$ より $x = 0, 3$'],
      params: {},
    },
    {
      id: 'b-completing',
      title: '平方完成',
      level: 'practice',
      difficulty: 2,
      prompt: '$x^2 - 8x + 10 = 0$ を解け。',
      fields: [set('x =', [surd(4, 1, 6), surd(4, -1, 6)])],
      hints: ['$x^2 - 8x + 16$ の形を作る。', '$(x-4)^2 = 6$ の形にしてから平方根をとる。'],
      solution: ['$(x-4)^2 = 6$', '$x = 4 \\pm \\sqrt{6}$'],
      params: {},
    },
    {
      id: 'b-other-root',
      title: 'もう1つの解',
      level: 'applied',
      difficulty: 2,
      prompt: '$x$ の2次方程式 $x^2 + ax - 12 = 0$ の解の1つが $x = 2$ である。$a$ の値と、もう1つの解を求めよ。',
      fields: [val('a =', 4), val('もう1つの解', -6)],
      hints: ['$x = 2$ を代入すると $a$ が決まる。', '$a$ を入れた方程式を因数分解すると、もう1つの解が出る。'],
      solution: ['$4 + 2a - 12 = 0$ より $a = 4$', '$x^2 + 4x - 12 = (x-2)(x+6) = 0$ より、もう1つは $x = -6$', 'よって $a = 4$、もう1つの解は $x = -6$'],
      params: {},
    },
    {
      id: 'b-consecutive',
      title: '連続する整数',
      level: 'applied',
      difficulty: 2,
      prompt: '連続する2つの自然数があり、それぞれの2乗の和は $145$ である。小さい方の数を求めよ。',
      fields: [val('小さい方', 8)],
      hints: ['小さい方を $n$ とすると大きい方は $n + 1$。', '$n^2 + (n+1)^2 = 145$ を整理する。$n$ は自然数。'],
      solution: ['$n^2 + (n+1)^2 = 145$', '$n^2 + n - 72 = 0$', '$(n+9)(n-8) = 0$。自然数なので $n = 8$'],
      params: {},
    },
    {
      id: 'b-integer-root',
      title: '整数の解をもつ確率の準備',
      level: 'applied',
      difficulty: 3,
      prompt: '$a, b$ はそれぞれ $1$ 以上 $6$ 以下の整数である。2次方程式 $x^2 - ax + b = 0$ の解がすべて整数になる $(a, b)$ は何組あるか。',
      fields: [val('組数', 7, '組')],
      hints: ['解を $p, q$ とおくと $a = p + q$、$b = pq$。', '$a, b$ が正なので $p, q$ は正の整数。'],
      solution: [
        '解を $p \\leqq q$ とすると $a = p+q \\leqq 6$、$b = pq \\leqq 6$。',
        '$(p, q) = (1,1), (1,2), (1,3), (1,4), (1,5), (2,2), (2,3)$ の $7$ 組。',
      ],
      params: {},
    },
    {
      id: 'b-count',
      title: '解の個数',
      level: 'applied',
      difficulty: 2,
      prompt: '2次方程式 $x^2 - 6x + k = 0$ の解がただ1つになるような定数 $k$ の値を求め、そのときの解を答えよ。',
      fields: [val('k =', 9), val('解 x =', 3)],
      hints: ['左辺が $(x - p)^2$ の形になる。', '$(x-3)^2 = x^2 - 6x + 9$ と定数項を比べる。'],
      solution: ['$x$ の係数の半分の2乗が定数項なら平方になる。', '$k = 9$、$(x-3)^2 = 0$ より $x = 3$'],
      params: {},
    },
  ],
};

function gcdAll(a: number, b: number, c: number): number {
  const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
  return g(g(a, b), c);
}

export default unit;
