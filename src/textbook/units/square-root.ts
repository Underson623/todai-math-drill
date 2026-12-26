import type { UnitDef } from '../types';
import { geom, pick, range, root, surd, tex, val, sgn, times } from '../lib';

const BASE = [2, 3, 5, 6, 7] as const;

const unit: UnitDef = {
  id: 'square-root',
  phase: 'phase0',
  order: 3,
  title: '平方根',
  summary: '根号の意味、簡単化と有理化、整数部分・小数部分',
  drill: [
    'sqrt-rationalize:simplify',
    'sqrt-rationalize:rationalize',
    'sqrt-rationalize:add-sub-mix',
    'sqrt-rationalize:int-frac-part',
  ],
  lessons: [
    {
      title: '√a は面積 a の正方形の1辺',
      formula: '$(\\sqrt{a})^2 = a$。$a, b$ が正なら $\\sqrt{a}\\sqrt{b} = \\sqrt{ab}$',
      why: [
        '面積 $2$ の正方形の1辺が $\\sqrt{2}$。$\\sqrt{a}\\sqrt{b}$ を2乗すると $ab$ になり、正なので $\\sqrt{ab}$ と一致する。',
        'だから $\\sqrt{12} = \\sqrt{4}\\sqrt{3} = 2\\sqrt{3}$ のように平方の因数は外に出せる。',
      ],
      figure: geom({
        points: { A: [0, 0], B: [2, 0], C: [2, 2], D: [0, 2], E: [1, 0], F: [2, 1], G: [1, 2], H: [0, 1] },
        segments: ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE'],
        shade: [['E', 'F', 'G', 'H']],
        hidden: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
        lengths: [['A', 'B', '2']],
        texts: [{ at: [1, 1], text: '面積 2' }],
        width: 180,
        alt: '面積4の正方形の中の面積2の正方形',
      }),
      ng: '$\\sqrt{2} + \\sqrt{3} = \\sqrt{5}$（和は根号の中で足せない）',
      ok: '足し引きできるのは根号の中が同じ項だけ。$2\\sqrt{3} + 5\\sqrt{3} = 7\\sqrt{3}$',
    },
    {
      title: '有理化は1をかける',
      formula: '$\\frac{b}{\\sqrt{a}} = \\frac{b\\sqrt{a}}{a}$',
      why: ['分母と分子に同じ $\\sqrt{a}$ をかけるのは $1$ をかけるのと同じ。分母は $(\\sqrt{a})^2 = a$ になる。'],
      ng: '$\\frac{8}{\\sqrt{2}} = 8\\sqrt{2}$（分母の $2$ で割り忘れる）',
      ok: '$\\frac{8\\sqrt{2}}{2} = 4\\sqrt{2}$',
    },
    {
      title: '小数部分は「元の数 − 整数部分」',
      formula: '$n^2 \\leqq m < (n+1)^2$ なら $\\sqrt{m}$ の整数部分は $n$、小数部分は $b = \\sqrt{m} - n$',
      why: [
        '小数は終わりなく続くので書ききれない。だから引き算の形で正確に表す。',
        '$b + n = \\sqrt{m}$ と移項して両辺を2乗すると根号が消える。',
      ],
      ng: '$\\sqrt{10}$ の小数部分を $0.16$ とする',
      ok: '$b = \\sqrt{10} - 3$。$(b+3)^2 = 10$ より $b^2 + 6b = 1$',
    },
  ],
  examples: [
    {
      title: '有理化と加減',
      difficulty: 1,
      prompt: '$\\sqrt{50} - \\frac{8}{\\sqrt{2}} + \\sqrt{18}$ を計算せよ。',
      steps: ['$\\sqrt{50} = 5\\sqrt{2}$、$\\sqrt{18} = 3\\sqrt{2}$', '$\\frac{8}{\\sqrt{2}} = \\frac{8\\sqrt{2}}{2} = 4\\sqrt{2}$', '$5\\sqrt{2} - 4\\sqrt{2} + 3\\sqrt{2} = 4\\sqrt{2}$'],
    },
    {
      title: '小数部分を含む式の値',
      difficulty: 2,
      prompt: '$\\sqrt{7}$ の小数部分を $b$ とするとき、$b^2 + 4b$ の値を求めよ。',
      steps: ['$2^2 < 7 < 3^2$ なので整数部分は $2$。$b = \\sqrt{7} - 2$', '$b + 2 = \\sqrt{7}$', '両辺を2乗: $b^2 + 4b + 4 = 7$', '$b^2 + 4b = 3$'],
    },
  ],
  generators: [
    {
      id: 'simplify',
      title: '根号を簡単にする',
      level: 'practice',
      difficulty: 1,
      drill: 'sqrt-rationalize:simplify',
      make: (rng) => {
        const r = pick(BASE, rng);
        const k = range(rng, 2, 9);
        return {
          prompt: `$\\sqrt{${k * k * r}}$ を $a\\sqrt{b}$ の形にせよ。`,
          fields: [val('値', root(k, r))],
          hints: ['平方数 $4, 9, 16, 25$ などで割れるか調べる。', '平方数が見つかったら $\\sqrt{a^2 b} = a\\sqrt{b}$ で外に出す。残りにまだ平方数がないか確かめる。'],
          solution: [`$${k * k * r} = ${k}^2 \\times ${r}$`, `$${tex(root(k, r))}$`],
          params: { m: k * k * r },
        };
      },
    },
    {
      id: 'mix',
      title: '有理化と加減',
      level: 'practice',
      difficulty: 1,
      drill: 'sqrt-rationalize:add-sub-mix',
      make: (rng) => {
        const r = pick([2, 3, 5], rng);
        const a = range(rng, 2, 6);
        const b = range(rng, 1, 5);
        let c = range(rng, 2, 5);
        if (a - b + c === 0) c += 1;
        return {
          prompt: `$\\sqrt{${a * a * r}} - \\frac{${b * r}}{\\sqrt{${r}}} + \\sqrt{${c * c * r}}$ を計算せよ。`,
          fields: [val('値', root(a - b + c, r))],
          hints: [`全部を $\\sqrt{${r}}$ の何倍かにそろえる。`, '分母に根号がある項は、先に有理化してから足し引きする。'],
          solution: [`$${a}\\sqrt{${r}} - ${b === 1 ? '' : b}\\sqrt{${r}} + ${c}\\sqrt{${r}}$`, `$= ${tex(root(a - b + c, r))}$`],
          params: { r, m: a * a * r, t: b * r, u: c * c * r },
        };
      },
    },
    {
      id: 'product',
      title: '根号を含む展開',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const r = pick(BASE, rng);
        const a = range(rng, 1, 6);
        let b = range(rng, -6, 6);
        if (b === 0) b = -a;
        const answer = surd(r + a * b, a + b, r);
        const bt = b < 0 ? `- ${-b}` : `+ ${b}`;
        return {
          prompt: `$(\\sqrt{${r}} + ${a})(\\sqrt{${r}} ${bt})$ を計算せよ。`,
          fields: [val('値', answer)],
          hints: ['乗法公式を使う。$(\\sqrt{a})^2 = a$。', '$(x+a)(x+b)$ の形。根号の項どうし、整数の項どうしをまとめる。'],
          solution: [`$${r} + (${a} ${bt})\\sqrt{${r}} + ${times(a, sgn(b))}$`, `$= ${tex(answer)}$`],
          params: { r, a, b },
        };
      },
    },
    {
      id: 'shift-square',
      title: '小数部分と式の値',
      level: 'applied',
      difficulty: 2,
      drill: 'sqrt-rationalize:int-frac-part',
      make: (rng) => {
        const a = range(rng, 2, 7);
        const m = range(rng, a * a + 1, (a + 1) * (a + 1) - 1);
        const e = range(rng, 0, 5);
        return {
          prompt: `$\\sqrt{${m}}$ の小数部分を $b$ とするとき、$b^2 + ${2 * a}b${e ? ` + ${e}` : ''}$ の値を求めよ。`,
          fields: [val('値', m - a * a + e)],
          hints: ['整数部分を求め、$b$ を引き算の形で書く。', '移項してから2乗する。'],
          solution: [`整数部分は $${a}$、$b = \\sqrt{${m}} - ${a}$`, `$(b + ${a})^2 = ${m}$`, `$b^2 + ${2 * a}b = ${m - a * a}$`, ...(e ? [`よって求める値は $${m - a * a} + ${e} = ${m - a * a + e}$`] : [])],
          params: { m, k: 2 * a, e },
        };
      },
    },
    {
      id: 'natural',
      title: '根号が整数になる n',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const r = pick([2, 3, 5, 6, 7, 10, 11, 15], rng);
        const k = range(rng, 1, 6);
        const m = k * k * r;
        return {
          prompt: `$\\sqrt{${m}n}$ が自然数になる最も小さい自然数 $n$ を求めよ。`,
          fields: [val('n =', r)],
          hints: ['根号の中が平方数になるようにする。', '素因数分解して、指数が奇数の素因数を探す。'],
          solution: [`$${m} = ${k}^2 \\times ${r}$`, `残りの $${r}$ をもう1つかければ平方数になる。$n = ${r}$`],
          params: { m },
        };
      },
    },
    {
      id: 'conjugate',
      title: '和と積を使う式の値',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const [p, q] = pick([[5, 2], [3, 2], [7, 3], [6, 5], [7, 5], [5, 3], [11, 7], [3, 1]] as const, rng);
        const diff = rng() < 0.5;
        const value = diff ? root(4, p * q) : surd(4 * p - (p - q));
        const rt = (v: number) => (v === 1 ? '1' : `\\sqrt{${v}}`);
        return {
          prompt: `$x = ${rt(p)} + ${rt(q)}$、$y = ${rt(p)} - ${rt(q)}$ のとき、$${diff ? 'x^2 - y^2' : 'x^2 + xy + y^2'}$ の値を求めよ。`,
          fields: [val('値', value)],
          hints: [diff ? '$(x+y)(x-y)$ にする。' : '$x + y$ と $xy$ を先に求め、$(x+y)^2 - xy$ にする。', '$x$ と $y$ は根号の前の符号だけが違う。和・差・積が簡単になる。'],
          solution: diff
            ? [`$x + y = 2${rt(p)}$、$x - y = ${q === 1 ? '2' : `2${rt(q)}`}$`, `$x^2 - y^2 = (x+y)(x-y) = 4\\sqrt{${p * q}}$`]
            : [`$x + y = 2${rt(p)}$、$xy = ${p - q}$`, `$(x+y)^2 - xy = ${4 * p} - ${p - q} = ${3 * p + q}$`],
          params: { p, q, diff: diff ? 1 : 0 },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-rationalize',
      title: '約分まで',
      level: 'practice',
      difficulty: 1,
      prompt: '$\\frac{6}{\\sqrt{12}}$ の分母を有理化して簡単にせよ。',
      fields: [val('値', root(1, 3))],
      hints: ['先に $\\sqrt{12} = 2\\sqrt{3}$ にする。', '分母と分子に $\\sqrt{3}$ をかける。'],
      solution: ['$\\frac{6}{2\\sqrt{3}} = \\frac{3}{\\sqrt{3}}$', '$= \\sqrt{3}$'],
      params: {},
    },
    {
      id: 'b-part',
      title: '整数部分と小数部分',
      level: 'applied',
      difficulty: 2,
      prompt: '$\\sqrt{10}$ の整数部分を $a$、小数部分を $b$ とするとき、$a^2 + b(b + 6)$ の値を求めよ。',
      fields: [val('値', 10)],
      hints: ['$(b+3)^2 = 10$ を使う。', '$3^2 < 10 < 4^2$ から $a$ が決まり、$b = \\sqrt{10} - a$。'],
      solution: ['$a = 3$、$b = \\sqrt{10} - 3$', '$b^2 + 6b = 1$ なので $9 + 1 = 10$'],
      params: {},
    },
    {
      id: 'b-count',
      title: '根号の大小と個数',
      level: 'applied',
      difficulty: 2,
      prompt: '$4 < \\sqrt{3n} < 6$ を満たす自然数 $n$ は何個あるか。',
      fields: [val('個数', 6, '個')],
      hints: ['すべて正なので2乗しても大小は変わらない。', '$16 < 3n < 36$ を満たす自然数 $n$ を数える。端は含まない。'],
      solution: ['$16 < 3n < 36$', '$n = 6, 7, 8, 9, 10, 11$ の $6$ 個'],
      params: {},
    },
    {
      id: 'b-reciprocal',
      title: '逆数との和',
      level: 'applied',
      difficulty: 2,
      prompt: '$x = \\sqrt{5} - 2$ のとき、$x^2 + 4x + 7$ の値を求めよ。',
      fields: [val('値', 8)],
      hints: ['$x + 2 = \\sqrt{5}$ と移項して2乗する。', '$x^2 + 4x$ の値が分かれば、そのまま代入できる。'],
      solution: ['$(x+2)^2 = 5$ より $x^2 + 4x = 1$', '$1 + 7 = 8$'],
      params: {},
    },
    {
      id: 'b-halves',
      title: '分母が残る有理化',
      level: 'practice',
      difficulty: 2,
      prompt: '$\\frac{3}{\\sqrt{2}} - \\sqrt{2}$ を計算せよ。',
      fields: [val('値', surd(0, 1, 2, 2))],
      hints: ['分母をそろえる。', '$\\frac{3}{\\sqrt{2}}$ を有理化して、$\\sqrt{2}$ の何倍かにそろえる。'],
      solution: ['$\\frac{3\\sqrt{2}}{2} - \\frac{2\\sqrt{2}}{2}$', '$= \\frac{\\sqrt{2}}{2}$'],
      params: {},
    },
    {
      id: 'b-part-value',
      title: '整数部分・小数部分を使う式の値',
      level: 'applied',
      difficulty: 3,
      prompt: '$\\frac{2}{3 - \\sqrt{7}}$ の整数部分を $a$、小数部分を $b$ とするとき、$a^2 + b^2 + 4b - \\frac{3}{b}$ の値を求めよ。',
      fields: [val('値', surd(26, -1, 7))],
      hints: ['まず分母を有理化して、大きさを調べる。', '$b^2 + 4b$ は $(b+2)^2 - 4$。$\\frac{3}{b}$ はもう一度有理化する。'],
      solution: [
        '$\\frac{2}{3-\\sqrt{7}} = 3 + \\sqrt{7}$ で、$2 < \\sqrt{7} < 3$ より $a = 5$、$b = \\sqrt{7} - 2$',
        '$b^2 + 4b = (b+2)^2 - 4 = 3$、$\\frac{3}{b} = \\frac{3}{\\sqrt{7}-2} = \\sqrt{7} + 2$',
        'よって $25 + 3 - (\\sqrt{7} + 2) = 26 - \\sqrt{7}$',
      ],
      params: {},
    },
  ],
};

export default unit;
