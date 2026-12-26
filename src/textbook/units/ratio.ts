import type { UnitDef } from '../types';
import { frac, gcd, pick, range, ratio, tape, tex, val } from '../lib';

const unit: UnitDef = {
  id: 'ratio',
  phase: 'phase0',
  order: 1,
  title: '比と割合',
  summary: '「何個分か」で考える比、比例配分、百分率、食塩水',
  drill: [],
  lessons: [
    {
      title: '比は「同じ大きさの何個分か」',
      formula: '$a : b$ は、同じ大きさのまとまりが $a$ 個分と $b$ 個分',
      why: [
        '$12$ 個と $18$ 個は、$6$ 個ずつのまとまりで見ると $2$ 個分と $3$ 個分。だから $12 : 18 = 2 : 3$。',
        '両方を同じ数でかけたり割ったりしても、まとまりの大きさが変わるだけで個数の関係は変わらない。',
      ],
      figure: tape(
        [
          { label: 'A（2個分）', parts: [{ size: 1, text: '6', shade: true }, { size: 1, text: '6', shade: true }] },
          { label: 'B（3個分）', parts: [{ size: 1, text: '6' }, { size: 1, text: '6' }, { size: 1, text: '6' }] },
        ],
        '6個ずつのまとまりが2個と3個',
      ),
      ng: '$12 : 18$ から同じ数を引いて $6 : 12$ にする（足し引きすると比は変わる）',
      ok: '同じ数で割る。$12 : 18 = 2 : 3$',
    },
    {
      title: '全体を分けるときは「合計の個数」',
      formula: '全体を $a : b$ に分けると、片方は 全体 $\\times \\frac{a}{a+b}$',
      why: [
        '$a : b$ に分けた全体は、まとまり $a + b$ 個分。まず $1$ 個分の大きさを出せば、あとは個数をかけるだけ。',
      ],
      figure: tape(
        [{ label: '全体 40 を 3 : 5', parts: [{ size: 3, text: '3個分', shade: true }, { size: 5, text: '5個分' }] }],
        '全体を3対5に分けた帯',
      ),
      ng: '全体 $40$ を $3 : 5$ に分けるのに $40 \\times \\frac{3}{5}$ とする',
      ok: '全体は $8$ 個分。$40 \\times \\frac{3}{8} = 15$',
    },
    {
      title: '割合は「もとにする量」を決める',
      formula: '比べる量 $=$ もとにする量 $\\times$ 割合（$1\\% = \\frac{1}{100}$）',
      why: [
        '「$A$ の $30\\%$」は、$A$ を $100$ 個に分けた $30$ 個分。「の」の前がもとにする量。',
        '$20\\%$ 増しは $1 + \\frac{20}{100}$ 倍、$20\\%$ 引きは $1 - \\frac{20}{100}$ 倍。',
      ],
      ng: '$20\\%$ 値上げして $20\\%$ 値引きすると元の値段に戻ると考える',
      ok: '$\\frac{6}{5} \\times \\frac{4}{5} = \\frac{24}{25}$ 倍。もとより安くなる',
    },
  ],
  examples: [
    {
      title: '比例式',
      difficulty: 1,
      prompt: '$3 : 4 = x : 20$ の $x$ を求めよ。',
      steps: ['右の項は $4$ から $20$ で $5$ 倍。', '左の項も $5$ 倍する。', '$x = 3 \\times 5 = 15$'],
    },
    {
      title: '値引き後の利益',
      difficulty: 2,
      prompt: '原価 $800$ 円の品物に $25\\%$ の利益を見込んで定価をつけ、定価の $10\\%$ 引きで売った。利益は何円か。',
      steps: [
        '定価は原価の $\\frac{5}{4}$ 倍: $800 \\times \\frac{5}{4} = 1000$ 円',
        '売値は定価の $\\frac{9}{10}$ 倍: $1000 \\times \\frac{9}{10} = 900$ 円',
        '利益は売値 $-$ 原価 $= 100$ 円',
      ],
    },
  ],
  generators: [
    {
      id: 'simplify',
      title: '比を簡単にする',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        let a = 1;
        let b = 1;
        while (gcd(a, b) !== 1 || a === b) {
          a = range(rng, 1, 9);
          b = range(rng, 1, 9);
        }
        const k = range(rng, 2, 12);
        return {
          prompt: `比 $${a * k} : ${b * k}$ を最も簡単な整数の比にせよ。`,
          fields: [ratio('比', a, b)],
          hints: ['両方を割り切れる数を探す。', '2つの数の最大公約数で、両方を一度に割る。'],
          solution: [`$${a * k}$ と $${b * k}$ の最大公約数は $${k}$。`, `両方を $${k}$ で割って $${a * k} : ${b * k} = ${a} : ${b}$`],
          params: { x: a * k, y: b * k },
        };
      },
    },
    {
      id: 'missing',
      title: '比例式の空欄',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const a = range(rng, 2, 9);
        let b = range(rng, 2, 9);
        if (b === a) b += 1;
        const c = range(rng, 2, 15);
        return {
          prompt: `$${a} : ${b} = ${c} : x$ の $x$ を求めよ。`,
          fields: [val('x =', frac(b * c, a))],
          hints: ['左の項が何倍になったかを見る。', '内項の積と外項の積は等しい。'],
          solution: [`$${a} \\times x = ${b} \\times ${c}$`, `$x = \\frac{${b * c}}{${a}}${gcd(b * c, a) > 1 ? ` = ${tex(frac(b * c, a))}` : ''}$`],
          params: { a, b, c },
        };
      },
    },
    {
      id: 'share',
      title: '比例配分',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const a = range(rng, 1, 7);
        const b = a + range(rng, 1, 5);
        const unitSize = range(rng, 3, 25) * 10;
        const total = (a + b) * unitSize;
        return {
          prompt: `$${total}$ 円を兄と弟で $${b} : ${a}$ に分ける。弟は何円か。`,
          fields: [val('弟', a * unitSize, '円')],
          hints: [`全体は何個分か。`, `$1$ 個分の金額を出す。`],
          solution: [`全体は $${a + b}$ 個分で、$1$ 個分は $${unitSize}$ 円。`, `弟は $${a}$ 個分: $${a * unitSize}$ 円`],
          params: { total, a, b },
        };
      },
    },
    {
      id: 'percent',
      title: '百分率',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const pct = pick([5, 10, 15, 20, 25, 30, 40, 60, 75, 80], rng);
        const base = range(rng, 2, 30) * 20;
        const part = (base * pct) / 100;
        const mode = range(rng, 0, 2);
        const prompt =
          mode === 0
            ? `$${base}$ 人の $${pct}\\%$ は何人か。`
            : mode === 1
              ? `$${part}$ 人は $${base}$ 人の何 $\\%$ か。`
              : `ある学校の $${pct}\\%$ が $${part}$ 人である。全体は何人か。`;
        return {
          prompt,
          fields: [val(mode === 1 ? '割合' : '人数', mode === 0 ? part : mode === 1 ? pct : base, mode === 1 ? '%' : '人')],
          hints: ['どれがもとにする量かを決める。', '「もとにする量 $\\times$ 割合 $=$ 比べる量」の式に、分かっている数を入れる。'],
          solution: [
            '比べる量 $=$ もとにする量 $\\times$ 割合。',
            mode === 0
              ? `$${base} \\times \\frac{${pct}}{100} = ${part}$（人）`
              : mode === 1
                ? `割合 $= \\frac{${part}}{${base}}$ なので $\\frac{${part}}{${base}} \\times 100 = ${pct}$（$\\%$）`
                : `全体を $x$ 人とすると $x \\times \\frac{${pct}}{100} = ${part}$。$x = ${part} \\times \\frac{100}{${pct}} = ${base}$`,
          ],
          params: { base, pct, part, mode },
        };
      },
    },
    {
      id: 'chain',
      title: '3つの比をつなぐ',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        let a = 0;
        let b = 0;
        let c = 0;
        let d = 0;
        do {
          a = range(rng, 2, 7);
          b = range(rng, 2, 7);
          c = range(rng, 2, 7);
          d = range(rng, 2, 7);
        } while (gcd(a, b) !== 1 || gcd(c, d) !== 1 || a === b || c === d || b === c);
        const l = (b * c) / gcd(b, c);
        let parts = [a * (l / b), l, d * (l / c)];
        const g = parts.reduce((x, y) => gcd(x, y));
        parts = parts.map((x) => x / g);
        return {
          prompt: `$A : B = ${a} : ${b}$、$B : C = ${c} : ${d}$ のとき、$A : B : C$ を最も簡単な整数の比で表せ。`,
          fields: [ratio('A : B : C', ...parts)],
          hints: [`両方の比で $B$ の値をそろえる。`, `$${b}$ と $${c}$ の最小公倍数は $${l}$。`],
          solution: [`$A : B = ${a * (l / b)} : ${l}$`, `$B : C = ${l} : ${d * (l / c)}$`, `$A : B : C = ${parts.join(' : ')}$`],
          params: { a, b, c, d },
        };
      },
    },
    {
      id: 'discount',
      title: '定価と利益',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const up = pick([30, 40, 50, 60], rng);
        const off = pick([5, 10, 15, 20], rng);
        const cost = range(rng, 2, 20) * 400;
        const price = (cost * (100 + up)) / 100;
        const sale = (price * (100 - off)) / 100;
        const gain = sale - cost;
        return {
          prompt: `原価のわからない品物に $${up}\\%$ の利益を見込んで定価をつけ、定価の $${off}\\%$ 引きで売ったところ、利益は $${gain}$ 円だった。原価はいくらか。`,
          fields: [val('原価', cost, '円')],
          hints: ['原価を $x$ 円として、定価と売値を $x$ で表す。', '利益は「売値 $-$ 原価」。これを $x$ の式にして等式をつくる。'],
          solution: [
            `売値は $x \\times \\frac{${100 + up}}{100} \\times \\frac{${100 - off}}{100}$`,
            `売値 $- x = ${gain}$ を解くと $x = ${cost}$`,
          ],
          params: { up, off, gain },
        };
      },
    },
    {
      id: 'salt',
      title: '食塩水を混ぜる',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const low = range(rng, 2, 8);
        const high = low + range(rng, 4, 12);
        // ちょうど中間の濃度は等量ずつになり、式を立てなくても解けるので避ける
        let mid = range(rng, low + 1, high - 1);
        while (2 * mid === low + high) mid = range(rng, low + 1, high - 1);
        const k = range(rng, 2, 8) * 10;
        const x = (high - mid) * k;
        const y = (mid - low) * k;
        const total = x + y;
        return {
          prompt: `濃度 $${low}\\%$ の食塩水と $${high}\\%$ の食塩水を混ぜて、$${mid}\\%$ の食塩水を $${total}$ g 作る。それぞれ何 g 混ぜるか。`,
          fields: [val(`${low}%の食塩水`, x, 'g'), val(`${high}%の食塩水`, y, 'g')],
          hints: ['食塩水の重さと、食塩の重さでそれぞれ式を作る。', '食塩の重さは「食塩水の重さ $\\times$ 濃度」。混ぜる前の合計と混ぜた後が等しい。'],
          solution: [
            `$x + y = ${total}$`,
            `$\\frac{${low}}{100}x + \\frac{${high}}{100}y = ${total} \\times \\frac{${mid}}{100}$`,
            `$x = ${x},\\ y = ${y}$`,
          ],
          params: { low, high, mid, total },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-fraction-ratio',
      title: '分数の比',
      level: 'practice',
      difficulty: 1,
      prompt: '$\\frac{2}{3} : \\frac{4}{5}$ を最も簡単な整数の比にせよ。',
      fields: [ratio('比', 5, 6)],
      hints: ['両方に分母の公倍数をかける。', '$3$ と $5$ の最小公倍数 $15$ を両方にかける。'],
      solution: ['$15$ 倍すると $10 : 12$。', '$= 5 : 6$'],
      params: {},
    },
    {
      id: 'b-up-down',
      title: '値上げと値引き',
      level: 'applied',
      difficulty: 2,
      prompt: '定価 $2000$ 円の品物を $20\\%$ 値上げしたあと、$20\\%$ 値引きした。今の値段は何円か。',
      fields: [val('値段', 1920, '円')],
      hints: ['2回目の割合のもとは、値上げ後の値段。', '$20\\%$ 値上げは $\\times 1.2$。分数で $\\times \\frac{6}{5}$ と書いて計算してもよい。'],
      solution: ['$2000 \\times \\frac{6}{5} = 2400$', '$2400 \\times \\frac{4}{5} = 1920$ 円'],
      params: {},
    },
    {
      id: 'b-give',
      title: '比が変わるやりとり',
      level: 'applied',
      difficulty: 2,
      prompt: '姉と妹の持っている金額の比は $5 : 3$ である。姉が妹に $400$ 円わたすと、比は $1 : 1$ になった。はじめの姉の金額を求めよ。',
      fields: [val('姉', 2000, '円')],
      hints: ['合計は変わらない。', 'はじめを $5k$ 円と $3k$ 円とおく。'],
      solution: ['$5k - 400 = 3k + 400$ より $k = 400$', '姉は $5k = 2000$ 円'],
      params: {},
    },
    {
      id: 'b-students',
      title: '男女の増減',
      level: 'applied',
      difficulty: 2,
      prompt: 'ある部の昨年の部員は $35$ 人だった。今年は男子が $20\\%$ 増え、女子が $20\\%$ 減って、全体で $1$ 人増えた。昨年の男子は何人か。',
      fields: [val('昨年の男子', 20, '人')],
      hints: ['昨年の男子を $x$ 人、女子を $35 - x$ 人とする。', '増減した人数だけで式を作る。'],
      solution: ['$\\frac{1}{5}x - \\frac{1}{5}(35 - x) = 1$', '$x - (35 - x) = 5$ より $x = 20$'],
      params: {},
    },
    {
      id: 'b-salt-draw',
      title: '食塩水をくみ出して水を加える',
      level: 'applied',
      difficulty: 3,
      prompt: '濃度 $10\\%$ の食塩水が $100$ g ある。まず $x$ g をくみ出して同じ重さの水を加え、よく混ぜる。次に $2x$ g をくみ出して同じ重さの水を加えたところ、濃度は $\\frac{24}{5}\\%$ になった。$x$ の値を求めよ。',
      fields: [val('x =', 20)],
      hints: ['くみ出すと食塩も同じ割合で減り、水を加えても食塩は増えない。', '残る食塩の割合は1回目が $\\frac{100-x}{100}$、2回目が $\\frac{100-2x}{100}$。解は範囲で吟味する。'],
      solution: [
        '食塩の重さは $10 \\times \\frac{100-x}{100} \\times \\frac{100-2x}{100} = \\frac{24}{5}$',
        '整理して $(100-x)(100-2x) = 4800$、$x^2 - 150x + 2600 = 0$',
        '$(x-20)(x-130) = 0$ で、$0 < 2x < 100$ より $x = 130$ は不適。',
        'よって $x = 20$',
      ],
      params: {},
    },
  ],
};

export default unit;
