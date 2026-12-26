import type { UnitDef } from '../types';
import { choice, expr, gcd, nonZero, pick, quad, range, set, surd, term, tex, val } from '../lib';

const lin = (a: number, b: number, v = 'x') => `(${a === 1 ? '' : a}${v}${b < 0 ? '-' : '+'}${Math.abs(b)})`;
const shown = (a: number, b: number) => `(${a === 1 ? '' : a}x ${term(b, '')})`;

const unit: UnitDef = {
  id: 'math1-expressions',
  phase: 'phase1',
  order: 14,
  title: '数I 数と式',
  summary: 'たすきがけ、対称式、絶対値、1次不等式、二重根号',
  drill: ['expand-factor:factor-basic', 'sqrt-rationalize:rationalize'],
  lessons: [
    {
      title: 'たすきがけ',
      formula: '$acx^2 + (ad+bc)x + bd = (ax+b)(cx+d)$',
      why: [
        '右辺を展開すると $x$ の係数は $ad + bc$。$a, c$ と $b, d$ を「たすき」にかけた和になる。',
        '$x^2$ の係数の分け方と定数項の分け方を試し、和が合う組を探す。',
      ],
      figure:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 90" width="220" height="90" role="img" aria-label="aとb、cとdを交差させてかけるたすきがけの図"><g stroke="currentColor" stroke-width="1.2" fill="none"><path d="M60 24L120 58M60 58L120 24"/><path d="M40 72H180"/></g><g fill="currentColor" font-size="13" text-anchor="middle"><text x="46" y="28">a</text><text x="46" y="62">c</text><text x="134" y="28">b</text><text x="134" y="62">d</text><text x="175" y="28">→ bc</text><text x="175" y="62">→ ad</text><text x="110" y="86">和が x の係数</text></g></svg>',
      ng: '定数項の分け方を1通り試しただけで「因数分解できない」とする',
      ok: '符号と順番を入れかえてすべて試す',
    },
    {
      title: '対称式は和と積で',
      formula: '$x^2+y^2 = (x+y)^2 - 2xy$、$x^3+y^3 = (x+y)^3 - 3xy(x+y)$',
      why: ['$(x+y)^3 = x^3 + 3x^2y + 3xy^2 + y^3$ の中の2項は $3xy(x+y)$ とまとめられる。'],
      ng: '$x$ と $y$ の値を直接2乗・3乗して計算が膨らむ',
      ok: '先に $x+y$ と $xy$ を求める',
    },
    {
      title: '不等式と絶対値',
      formula: '両辺に負の数をかけると不等号は逆向き。$|x-a| < b \\Leftrightarrow a-b < x < a+b$（$b>0$）',
      why: [
        '$2 < 3$ の両辺を $-1$ 倍すると $-2 > -3$。数直線の左右が反転する。',
        '$|x-a|$ は数直線上の $x$ と $a$ の距離。',
      ],
      ng: '$-2x > 6$ から $x > -3$ とする',
      ok: '$x < -3$',
    },
  ],
  examples: [
    {
      title: 'たすきがけの例',
      difficulty: 2,
      prompt: '$3x^2 + 5x - 2$ を因数分解せよ。',
      steps: ['$x^2$ の係数 $3 = 3 \\times 1$。', '定数項 $-2 = (-1) \\times 2$ を試す。', '$3 \\times 2 + 1 \\times (-1) = 5$ で一致。', '$(3x - 1)(x + 2)$'],
    },
    {
      title: '二重根号',
      difficulty: 3,
      prompt: '$\\sqrt{8 + 2\\sqrt{15}}$ を簡単にせよ。',
      steps: ['足して $8$、かけて $15$ の2数は $5$ と $3$。', '$(\\sqrt{5} + \\sqrt{3})^2 = 8 + 2\\sqrt{15}$', '中身は正なので $\\sqrt{5} + \\sqrt{3}$'],
    },
  ],
  generators: [
    {
      id: 'tasuki',
      title: 'たすきがけの因数分解',
      level: 'practice',
      difficulty: 2,
      drill: 'expand-factor:factor-basic',
      make: (rng) => {
        let a = 2;
        let b = 1;
        let c = 1;
        let d = 1;
        do {
          a = pick([2, 3, 4, 5], rng);
          c = pick([1, 2, 3], rng);
          b = nonZero(rng, -5, 5);
          d = nonZero(rng, -5, 5);
        } while (gcd(a, b) !== 1 || gcd(c, d) !== 1);
        return {
          prompt: `$${quad(a * c, a * d + b * c, b * d)}$ を因数分解せよ。`,
          fields: [expr('因数分解', `${lin(a, b)}${lin(c, d)}`, 'factored', 2)],
          hints: [`$x^2$ の係数 $${a * c}$ と定数項 $${b * d}$ の分け方を試す。`, '斜めにかけた2つの積の和が、$x$ の係数になる組を選ぶ。'],
          solution: [
            `$x^2$ の係数は $${a} \\times ${c}$、定数項は $${b < 0 ? `(${b})` : b} \\times ${d < 0 ? `(${d})` : d}$ に分ける。`,
            `たすきの和は $${a} \\times ${d < 0 ? `(${d})` : d} + ${b < 0 ? `(${b})` : b} \\times ${c} = ${a * d + b * c}$ で、$x$ の係数に一致する。`,
            `$${shown(a, b)}${shown(c, d)}$`,
          ],
          params: { a: a * c, b: a * d + b * c, c: b * d },
        };
      },
    },
    {
      id: 'inequality',
      title: '1次不等式',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -6, 6);
        const x = range(rng, -8, 8);
        const b = range(rng, -9, 9);
        const c = a * x + b;
        const greater = a > 0;
        return {
          prompt: `不等式 $${a === 1 ? '' : a === -1 ? '-' : a}x ${term(b, '')} > ${c}$ を解け。`,
          fields: [choice('向き', ['x > □', 'x < □'], greater ? 'x > □' : 'x < □'), val('□', x)],
          hints: ['負の数で割ると不等号の向きが逆になる。', '定数を右辺に移項してから、$x$ の係数で両辺を割る。'],
          solution: [
            `定数を移項して $${a === 1 ? '' : a === -1 ? '-' : a}x > ${c - b}$`,
            a < 0 ? `負の数 $${a}$ で割るので向きが逆になる。` : '正の数で割るので向きはそのまま。',
            `よって $x ${greater ? '>' : '<'} ${x}$。向きは「x ${greater ? '>' : '<'} □」で、□ $= ${x}$`,
          ],
          params: { a, b, c },
        };
      },
    },
    {
      id: 'absolute',
      title: '絶対値の方程式',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const a = nonZero(rng, -8, 8);
        const b = range(rng, 1, 9);
        return {
          prompt: `$|x ${term(-a, '')}| = ${b}$ を解け。`,
          fields: [set('x =', [a - b, a + b])],
          hints: [`数直線で $${a}$ から距離が $${b}$ の点。`, '解は2つ。中身が正の値の場合と負の値の場合。'],
          solution: [`$x ${term(-a, '')} = \\pm ${b}$`, `$x = ${a - b}, ${a + b}$`],
          params: { a, b },
        };
      },
    },
    {
      id: 'symmetric',
      title: '無理数の対称式',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const [p, q] = pick([[2, 1], [3, 1], [3, 2], [5, 1], [5, 3], [6, 2], [7, 3], [7, 5]] as const, rng);
        const cube = rng() < 0.4;
        const value = cube ? surd(0, 2 * (p + 3 * q), p) : surd(2 * (p + q));
        const rt = (v: number) => (v === 1 ? '1' : `\\sqrt{${v}}`);
        return {
          prompt: `$x = ${rt(p)} + ${rt(q)}$、$y = ${rt(p)} - ${rt(q)}$ のとき、$${cube ? 'x^3 + y^3' : 'x^2 + y^2'}$ の値を求めよ。`,
          fields: [val('値', value)],
          hints: ['$x+y$ と $xy$ を先に求める。', '$x^2 + y^2$ や $x^3 + y^3$ を、$x+y$ と $xy$ だけの式に直す。'],
          solution: [
            `$x + y = 2${rt(p)}$、$xy = ${p - q}$`,
            cube
              ? `$(x+y)^3 - 3xy(x+y) = (2${rt(p)})^3 - 3 \\times ${p - q} \\times 2${rt(p)}$`
              : `$(x+y)^2 - 2xy = (2${rt(p)})^2 - 2 \\times ${p - q}$`,
            `よって $${cube ? 'x^3 + y^3' : 'x^2 + y^2'} = ${tex(value)}$`,
          ],
          params: { p, q, cube: cube ? 1 : 0 },
        };
      },
    },
    {
      id: 'integers',
      title: '不等式を満たす整数の個数',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, -5, 5);
        const b = range(rng, 2, 9);
        const k = range(rng, 2, 4);
        const m = b * k;
        const center = a * k + range(rng, 0, k - 1);
        let count = 0;
        for (let x = -60; x <= 60; x += 1) if (Math.abs(k * x - center) < m) count += 1;
        return {
          prompt: `不等式 $|${k}x ${term(-center, '')}| < ${m}$ を満たす整数 $x$ は何個あるか。`,
          fields: [val('個数', count, '個')],
          hints: ['絶対値をはずして $-c < \\ldots < c$ の形にする。', '$x$ について解いたら、端の値を含むかどうかを確かめて数える。'],
          solution: [`$${center - m} < ${k}x < ${center + m}$`, `整数は $${count}$ 個。`],
          params: { k, center, m },
        };
      },
    },
    {
      id: 'double-root',
      title: '二重根号',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const [p, q] = pick([[3, 2], [5, 2], [5, 3], [7, 2], [7, 3], [6, 5], [7, 5], [10, 3], [11, 2], [13, 2]] as const, rng);
        const minus = rng() < 0.5;
        const prod = p * q;
        const s = p + q;
        const given = `\\sqrt{${s} ${minus ? '-' : '+'} 2\\sqrt{${prod}}}`;
        const answer = `\\sqrt{${p}} ${minus ? '-' : '+'} \\sqrt{${q}}`;
        const options = [
          `√${p} + √${q}`,
          `√${p} − √${q}`,
          `√${q} − √${p}`,
          `√${s}`,
        ];
        return {
          prompt: `$${given}$ の二重根号をはずせ。`,
          fields: [choice('値', options, minus ? `√${p} − √${q}` : `√${p} + √${q}`)],
          hints: ['$\\sqrt{s \\pm 2\\sqrt{p}}$ の形は、足して $s$、かけて $p$ になる2数を探す。', '根号の値は0以上。'],
          solution: [
            `足して $${s}$、かけて $${prod}$ の2数は $${p}$ と $${q}$。`,
            `$(${answer})^2 = ${s} ${minus ? '-' : '+'} 2\\sqrt{${prod}}$ で、$${answer} > 0$`,
            `よって「√${p} ${minus ? '−' : '+'} √${q}」`,
          ],
          params: { s, prod, minus: minus ? 1 : 0 },
        };
      },
    },
    {
      id: 'two-variables',
      title: '2文字の因数分解',
      level: 'applied',
      difficulty: 3,
      make: (rng) => {
        const a = nonZero(rng, -5, 5);
        const b = nonZero(rng, -5, 5);
        // (x + y + a)(x + 2y + b)
        const parts = [
          'x^2',
          '3xy',
          '2y^2',
          term(a + b, 'x').trim(),
          term(2 * a + b, 'y').trim(),
          term(a * b, '').trim(),
        ];
        const poly = parts
          .filter((t) => t !== '')
          .map((t, i) => (i === 0 ? t : /^[+-]/.test(t) ? `${t[0]} ${t.slice(1).trim()}` : `+ ${t}`))
          .join(' ');
        return {
          prompt: `$${poly}$ を因数分解せよ。`,
          fields: [expr('因数分解', `(x+y${a < 0 ? '-' : '+'}${Math.abs(a)})(x+2y${b < 0 ? '-' : '+'}${Math.abs(b)})`, 'factored', 2)],
          hints: ['$x$ について整理してから、たすきがけ。', '$y$ だけの部分を先に因数分解すると、組み合わせが見える。'],
          solution: [
            `$x$ について整理すると、定数の部分は $(y ${term(a, '')})(2y ${term(b, '')})$。`,
            `$y ${term(a, '')}$ と $2y ${term(b, '')}$ の和が $x$ の係数になる。`,
            `$(x + y ${term(a, '')})(x + 2y ${term(b, '')})$`,
          ],
          params: { xl: a + b, yl: 2 * a + b, c: a * b },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-square',
      title: '3項の平方',
      level: 'practice',
      difficulty: 2,
      prompt: '$(x + y + 2)^2$ を展開せよ。',
      fields: [expr('展開', 'x^2+y^2+2xy+4x+4y+4', 'expanded')],
      hints: ['$A = x + y$ と置く。', '$(A+2)^2$ を展開してから $A$ を戻す。'],
      solution: ['$A = x + y$ と置くと $(A + 2)^2 = A^2 + 4A + 4$', '$A$ を戻して $x^2 + 2xy + y^2 + 4x + 4y + 4$', 'よって $x^2+y^2+2xy+4x+4y+4$'],
      params: {},
    },
    {
      id: 'b-reciprocal',
      title: '逆数の対称式',
      level: 'applied',
      difficulty: 2,
      prompt: '$x + \\frac{1}{x} = 4$ のとき、$x^2 + \\frac{1}{x^2}$ と $x^3 + \\frac{1}{x^3}$ の値を求めよ。',
      fields: [val('2乗の和', 14), val('3乗の和', 52)],
      hints: ['$x \\times \\frac{1}{x} = 1$。', '和を2乗・3乗して展開すると、余分な項は $x \\times \\frac{1}{x}$ で数になる。'],
      solution: ['$4^2 - 2 = 14$', '$4^3 - 3 \\times 4 = 52$', 'よって2乗の和は $14$、3乗の和は $52$'],
      params: {},
    },
    {
      id: 'b-system',
      title: '連立不等式',
      level: 'applied',
      difficulty: 2,
      prompt: '連立不等式 $2x - 3 < 5$、$3x + 4 \\geqq -2$ を解け。',
      fields: [val('下の端（以上）', -2), val('上の端（未満）', 4)],
      hints: ['それぞれ解いて共通の範囲をとる。', '数直線に2つの範囲をかいて、重なる部分を読む。'],
      solution: ['$x < 4$ と $x \\geqq -2$', '$-2 \\leqq x < 4$'],
      params: {},
    },
    {
      id: 'b-part',
      title: '有理化と整数部分',
      level: 'applied',
      difficulty: 2,
      prompt: '$\\frac{2}{\\sqrt{3} - 1}$ の整数部分を $a$、小数部分を $b$ とするとき、$a$ と $b$ を求めよ。',
      fields: [val('a =', 2), val('b =', surd(-1, 1, 3))],
      hints: ['分母を有理化する。', '有理化した値が、どの整数とどの整数の間かを調べる。'],
      solution: ['$\\frac{2(\\sqrt{3}+1)}{2} = \\sqrt{3} + 1$', '$\\sqrt{3} + 1 = 2.73\\ldots$ なので整数部分は $2$', 'よって $a = 2$、$b = -1 + \\sqrt{3}$'],
      params: {},
    },
  ],
};

export default unit;
