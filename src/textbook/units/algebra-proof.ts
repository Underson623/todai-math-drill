import type { UnitDef } from '../types';
import { choice, pick, range, val, equals, times } from '../lib';

const CHECK = [
  '1行目で文字が整数（自然数）であることを宣言した',
  '結論を先に書かず、左辺から計算した',
  '「整数 × 整数のかたまり」の形にした',
  'かっこの中が整数だと述べて結んだ',
];

const unit: UnitDef = {
  id: 'algebra-proof',
  phase: 'phase0',
  order: 13,
  title: '文字式の論証',
  summary: '整数の表し方、宣言から結びまでの書き方、余りの性質',
  drill: [],
  lessons: [
    {
      title: '整数の表し方',
      formula: '偶数 $2n$、奇数 $2n+1$、連続する整数 $n, n+1, n+2$、$3$ で割ると $1$ 余る数 $3n+1$（$n$ は整数）',
      why: [
        '文字を使うと、すべての整数を一度に扱える。具体例をいくつ確かめても証明にはならない。',
        '関係のない2つの数は別の文字で置く。同じ文字にすると「連続する」などの余分な条件がつく。',
      ],
      ng: '2つの奇数を $2n+1$ と $2n+3$ で表す（連続する場合しか示せない）',
      ok: '$2m+1$ と $2n+1$ のように別の文字にする',
    },
    {
      title: '証明は4行で一本道',
      formula: '宣言 → 左辺の計算 → 示したい形を作る → 結び',
      why: [
        '「$k$ の倍数」を示すには $k \\times$（整数）の形を作ればよい。',
        '示したい式を1行目で等号で結ぶと、結論を使って結論を示すことになる。',
      ],
      figure:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 132" width="220" height="132" role="img" aria-label="宣言、計算、形づくり、結びの順の流れ図"><g fill="none" stroke="currentColor" stroke-width="1.2"><rect x="10" y="4" width="200" height="24" rx="4"/><rect x="10" y="38" width="200" height="24" rx="4"/><rect x="10" y="72" width="200" height="24" rx="4"/><rect x="10" y="106" width="200" height="24" rx="4"/><path d="M110 28v10M110 62v10M110 96v10"/></g><g fill="currentColor" font-size="11" text-anchor="middle"><text x="110" y="20">1 宣言：n を整数とする</text><text x="110" y="54">2 計算：左辺を展開して整理</text><text x="110" y="88">3 形：k ×（整数）にする</text><text x="110" y="122">4 結び：よって k の倍数</text></g></svg>',
      ng: '「整数である」と言わずに終える',
      ok: '「$n+1$ は整数なので $3(n+1)$ は $3$ の倍数」まで書く',
    },
  ],
  examples: [
    {
      title: '連続する3つの整数の和',
      difficulty: 1,
      prompt: '連続する3つの整数の和は3の倍数になることを証明せよ。',
      steps: ['$n$ を整数とすると、3つの整数は $n, n+1, n+2$ と表せる。', '和は $n + (n+1) + (n+2) = 3n + 3$', '$= 3(n+1)$', '$n+1$ は整数なので $3(n+1)$ は $3$ の倍数。よって和は $3$ の倍数になる。'],
    },
    {
      title: '奇数の2乗の差',
      difficulty: 2,
      prompt: '連続する2つの奇数の2乗の差は8の倍数になることを証明せよ。',
      steps: ['$n$ を整数とすると、2つの奇数は $2n-1, 2n+1$ と表せる。', '$(2n+1)^2 - (2n-1)^2 = (4n^2+4n+1) - (4n^2-4n+1)$', '$= 8n$', '$n$ は整数なので $8n$ は $8$ の倍数。'],
    },
  ],
  generators: [
    {
      id: 'digits',
      title: '位を入れかえた数',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const a = range(rng, 2, 9);
        const b = range(rng, 1, a - 1);
        const plus = rng() < 0.5;
        const value = plus ? a + b : a - b;
        const k = plus ? 11 : 9;
        return {
          prompt: `十の位が $${a}$、一の位が $${b}$ の2けたの数と、位を入れかえた数の${plus ? '和' : '差'}は $${k} \\times$ □ と表せる。□ に入る数を求めよ。`,
          fields: [val('□', value)],
          hints: ['2けたの数は $10a + b$。', '式を整理して、共通な数でくくる。'],
          solution: [`$(10a+b) ${plus ? '+' : '-'} (10b+a) = ${k}(a ${plus ? '+' : '-'} b)$`, `□ $= ${value}$`],
          params: { a, b, plus: plus ? 1 : 0 },
        };
      },
    },
    {
      id: 'represent',
      title: '整数の表し方を選ぶ',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const d = range(rng, 3, 9);
        const r = range(rng, 1, d - 1);
        const options = [`${d}n + ${r}`, `${r === 1 ? '' : r}n + ${d}`, `${d}(n + ${r})`, `n + ${r}`];
        return {
          prompt: `$n$ を整数とする。$${d}$ で割ると $${r}$ 余る整数を表す式を選べ。`,
          fields: [choice('式', options, `${d}n + ${r}`)],
          hints: ['割られる数 = 割る数 × 商 + 余り。', '「割る数」が $n$ の係数になる。'],
          solution: ['割られる数 $=$ 割る数 $\\times$ 商 $+$ 余り。', `割る数は $${d}$、余りは $${r}$。商を $n$ とすると $${d}n + ${r}$`],
          params: { d, r },
        };
      },
    },
    {
      id: 'remainder',
      title: '積や和の余り',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const d = pick([3, 4, 5, 7], rng);
        const r = range(rng, 1, d - 1);
        const s = range(rng, 1, d - 1);
        const product = rng() < 0.5;
        const value = (product ? r * s : r + s) % d;
        return {
          prompt: `$${d}$ で割ると $${r}$ 余る整数 $A$ と、$${s}$ 余る整数 $B$ がある。${product ? '積 $AB$' : '和 $A + B$'} を $${d}$ で割った余りを求めよ。`,
          fields: [val('余り', value)],
          hints: [`$A = ${d}m + ${r}$、$B = ${d}n + ${s}$ と置く。`, '計算結果を「割る数 $\\times$ 整数 $+$ 余り」の形にする。余りは割る数より小さい。'],
          solution: [`$${d}$ でくくれない定数の部分は $${product ? equals(times(r, s), r * s) : `${r} + ${s} = ${r + s}`}$`, `これを $${d}$ で割った余りは $${value}$`],
          params: { d, r, s, product: product ? 1 : 0 },
        };
      },
    },
    {
      id: 'proof-consecutive',
      title: '連続する整数の和の証明',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const k = pick([3, 5, 7, 9, 11, 13], rng);
        const h = (k - 1) / 2;
        return {
          prompt: `連続する $${k}$ 個の整数の和は $${k}$ の倍数になることを証明する。空欄を選び、全文を自分で書いてみよう。\n中央の整数を $n$ とすると、$${k}$ 個の整数は $n-${h}$ から $n+${h}$ まで。\n和は ア。イ なので、和は $${k}$ の倍数。`,
          fields: [
            choice('ア', [`${k}n`, `${k}n + ${h}`, `n + ${k}`], `${k}n`),
            choice('イ', ['n は整数', 'n は奇数', `n は ${k} の倍数`], 'n は整数'),
          ],
          proof: {
            model: [
              `$n$ を整数とすると、連続する $${k}$ 個の整数は中央を $n$ として $n-${h}, \\ldots, n, \\ldots, n+${h}$ と表せる。`,
              `和は $(n-${h}) + \\cdots + n + \\cdots + (n+${h}) = ${k}n$`,
              `$n$ は整数なので $${k}n$ は $${k}$ の倍数である。`,
              `よって、連続する $${k}$ 個の整数の和は $${k}$ の倍数になる。`,
            ],
            checklist: CHECK,
          },
          hints: ['中央から同じだけ離れた2数の和は $2n$。', 'すべて足すと、$\\pm$ の部分が打ち消し合う。'],
          solution: [
            `和は $(n-${h}) + \\cdots + (n+${h})$ で、定数の部分が打ち消し合って $${k}n$ になる。`,
            `よって ア は「${k}n」、イ は「n は整数」。和は $${k}$ の倍数。`,
          ],
          params: { k },
        };
      },
    },
    {
      id: 'proof-square-diff',
      title: '2乗の差の証明',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const k = range(rng, 1, 8);
        const m = 4 * k;
        return {
          prompt: `差が $${2 * k}$ である2つの整数 $x$、$x + ${2 * k}$ について、大きい方の2乗から小さい方の2乗を引いた差は $${m}$ の倍数になる。\n中央の整数を $n$ とすると2数は $n - ${k}$、$n + ${k}$。差は ア $= ${m} \\times$ イ。`,
          fields: [
            choice('ア', [`${m}n`, `${2 * k}n`, `${m}n + ${2 * k * k}`], `${m}n`),
            choice('イ', ['n', '2n', `n + ${k}`], 'n'),
          ],
          proof: {
            model: [
              `$n$ を整数とすると、2数は $n-${k}, n+${k}$ と表せる。`,
              `$(n+${k})^2 - (n-${k})^2 = (n^2 + ${2 * k}n + ${k * k}) - (n^2 - ${2 * k}n + ${k * k})$`,
              `$= ${m}n$`,
              `$n$ は整数なので $${m}n$ は $${m}$ の倍数である。`,
            ],
            checklist: CHECK,
          },
          hints: ['和と差の積にしてもよい。', '$(n+k)^2 - (n-k)^2$ を展開すると、$n^2$ と定数が消える。'],
          solution: [
            `$(n+${k})^2 - (n-${k})^2 = ${m}n$`,
            `よって ア は「${m}n」、イ は「n」。差は $${m}$ の倍数。`,
          ],
          params: { k },
        };
      },
    },
    {
      id: 'proof-remainder',
      title: '余りの積の証明',
      level: 'applied',
      difficulty: 3,
      make: (rng) => {
        const d = pick([3, 5, 7], rng);
        const r = range(rng, 1, d - 1);
        const s = range(rng, 1, d - 1);
        const rem = (r * s) % d;
        const q = (r * s - rem) / d;
        const inside = `${d}mn + ${s === 1 ? '' : s}m + ${r === 1 ? '' : r}n${q ? ` + ${q}` : ''}`;
        const opts = [...new Set([rem, (r + s) % d, (rem + 1) % d, (rem + 2) % d])].slice(0, 3).map(String).sort();
        return {
          prompt: `$${d}$ で割ると $${r}$ 余る自然数 $A$ と、$${s}$ 余る自然数 $B$ がある。積 $AB$ を $${d}$ で割った余りを求め、理由を説明する。\n$m, n$ を0以上の整数とし、$A = ${d}m + ${r}$、$B = ${d}n + ${s}$。\n$AB = ${d}(${inside}) + $ ア。よって余りは ア。`,
          fields: [choice('ア', opts, String(rem))],
          proof: {
            model: [
              `$m, n$ を0以上の整数とすると $A = ${d}m + ${r}$、$B = ${d}n + ${s}$ と表せる。`,
              `$AB = ${d * d}mn + ${d * s}m + ${d * r}n + ${r * s}$`,
              `$= ${d}(${inside}) + ${rem}$`,
              `$${inside}$ は0以上の整数なので、$AB$ を $${d}$ で割った余りは $${rem}$ である。`,
            ],
            checklist: ['2数を別の文字で置いた', `${d}でくくり、残りを割る数より小さくした`, 'かっこの中が整数だと述べた', '余りを答えとして明記した'],
          },
          hints: [r * s < d ? `$${d}$ でくくると、定数の積 $${r * s}$ だけが残る。` : `定数の積 $${r * s}$ からもう一度 $${d}$ を取り出す。`, '展開して、割る数でくくれる部分とくくれない定数に分ける。'],
          solution: [
            `$AB = ${d * d}mn + ${d * s}m + ${d * r}n + ${r * s}$`,
            `$= ${d}(${inside}) + ${rem}$`,
            `よって ア は「${rem}」。$AB$ を $${d}$ で割った余りは $${rem}$`,
          ],
          params: { d, r, s },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-two-digit',
      title: '入れかえた数との差',
      level: 'practice',
      difficulty: 2,
      prompt: '2けたの自然数の十の位を $a$、一の位を $b$ とする。元の数から位を入れかえた数を引くと $9 \\times$ □ になる。□ を選べ。',
      fields: [choice('□', ['(a − b)', '(a + b)', '(b − a)'], '(a − b)')],
      hints: ['$(10a + b) - (10b + a)$', 'かっこを外して整理し、$9$ でくくる。'],
      solution: ['元の数は $10a + b$、入れかえた数は $10b + a$。', '差は $(10a + b) - (10b + a) = 9a - 9b = 9(a - b)$', 'よって □ は「(a − b)」'],
      params: {},
    },
    {
      id: 'b-even-product',
      title: '偶数の積に1を加える',
      level: 'applied',
      difficulty: 2,
      prompt: '連続する2つの偶数の積に1を加えると、奇数の2乗になることを証明する。\n$n$ を整数として2数を $2n, 2n+2$ と置くと、$2n(2n+2) + 1 = $ ア $= $ イ。',
      fields: [
        choice('ア', ['4n² + 4n + 1', '4n² + 2n + 1', '4n² + 4n'], '4n² + 4n + 1'),
        choice('イ', ['(2n + 1)²', '(2n + 2)²', '(4n + 1)²'], '(2n + 1)²'),
      ],
      proof: {
        model: ['$n$ を整数とすると、連続する2つの偶数は $2n, 2n+2$ と表せる。', '$2n(2n+2) + 1 = 4n^2 + 4n + 1$', '$= (2n+1)^2$', '$2n+1$ は奇数なので、奇数の2乗になる。'],
        checklist: ['$n$ が整数であることを宣言した', '$2n(2n+2) + 1$ を展開して整理した', '$(2n+1)^2$ の形にした', '$2n+1$ が奇数だと述べて結んだ'],
      },
      hints: ['展開してから平方の形にする。', '$4n^2 + 4n + 1$ は何の2乗かを考える。'],
      solution: ['$2n(2n+2) + 1 = 4n^2 + 4n + 1 = (2n+1)^2$', 'よって ア は「4n² + 4n + 1」、イ は「(2n + 1)²」'],
      params: {},
    },
    {
      id: 'b-six',
      title: '連続する3数の積',
      level: 'applied',
      difficulty: 2,
      prompt: '連続する3つの自然数の積が6の倍数になる理由を説明する。\n3つの中には ア の倍数が少なくとも1つあり、イ の倍数がちょうど1つある。',
      fields: [choice('ア', ['2', '4', '6'], '2'), choice('イ', ['3', '4', '6'], '3')],
      proof: {
        model: ['連続する2数の一方は偶数なので、3つの中に2の倍数が少なくとも1つある。', '3で割った余りは順に並ぶので、3つの中に3の倍数がちょうど1つある。', '2と3は互いに素なので、積は $2 \\times 3 = 6$ の倍数になる。'],
        checklist: ['2の倍数がある理由を書いた', '3の倍数がある理由を書いた', '2と3が互いに素であることに触れた'],
      },
      hints: ['2と3に分けて考える。', '$6 = 2 \\times 3$ で、$2$ と $3$ は互いに素。'],
      solution: ['連続する3数には、2の倍数が少なくとも1つ、3の倍数がちょうど1つある。', '2と3は互いに素なので、積は $2 \\times 3 = 6$ の倍数。'],
      params: {},
    },
    {
      id: 'b-odd-squares',
      title: '任意の2つの奇数',
      level: 'applied',
      difficulty: 3,
      prompt: '2つの奇数 $a > b$ について $a^2 - b^2$ が8の倍数になることを示す。$a = 2m+1$、$b = 2n+1$ とすると $a^2 - b^2 = 4(m-n)($ ア $)$。$(m-n)$ と (ア) の一方は必ず イ。',
      fields: [
        choice('ア', ['m + n + 1', 'm + n', 'm + n + 2'], 'm + n + 1'),
        choice('イ', ['偶数', '奇数', '3の倍数'], '偶数'),
      ],
      proof: {
        model: ['$m, n$ を整数とし $a = 2m+1$、$b = 2n+1$ とおく。', '$a^2 - b^2 = (a-b)(a+b) = 4(m-n)(m+n+1)$', '$(m+n+1) - (m-n) = 2n+1$ は奇数なので、2数の一方は偶数。', 'よって $(m-n)(m+n+1)$ は偶数で、$a^2 - b^2$ は8の倍数になる。'],
        checklist: ['2つの奇数を別の文字 $m, n$ で置いた', '$4(m-n)(m+n+1)$ の形にした', '$(m-n)$ と $(m+n+1)$ の一方が偶数である理由を書いた', '8の倍数だと述べて結んだ'],
      },
      hints: ['和と差の積。', '$(m-n)$ と $(m+n+1)$ の偶奇を比べる。'],
      solution: [
        '$a^2 - b^2 = 4(m-n)(m+n+1)$ で、$(m-n)$ と $(m+n+1)$ の一方は偶数なので、8の倍数。',
        'よって ア は「m + n + 1」、イ は「偶数」',
      ],
      params: {},
    },
  ],
};

export default unit;
