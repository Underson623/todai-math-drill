import type { UnitDef } from '../types';
import { frac, gcd, grid, pick, range, tex, val, times } from '../lib';

/** 36通りのうち c 通りの確率。約分できるときだけ約分後を書く */
const prob36 = (c: number) =>
  `確率は $\\frac{${c}}{36}${c > 0 && gcd(c, 36) > 1 ? ` = ${tex(frac(c, 36))}` : ''}$`;

const count = (test: (a: number, b: number) => boolean) => {
  let c = 0;
  for (let a = 1; a <= 6; a += 1) for (let b = 1; b <= 6; b += 1) if (test(a, b)) c += 1;
  return c;
};
const C2 = (n: number) => (n * (n - 1)) / 2;

const unit: UnitDef = {
  id: 'probability',
  phase: 'phase0',
  order: 12,
  title: '確率',
  summary: '同様に確からしい場合、表で数える、戻す・戻さない、余事象',
  drill: [
    'probability-basic:dice-sum-diff',
    'probability-basic:dice-multiple',
    'probability-basic:ball-draw',
    'probability-basic:complement-event',
  ],
  lessons: [
    {
      title: '確率は「同じ確からしさ」の数え上げ',
      formula: '確率 $= \\frac{あてはまる場合の数}{全部の場合の数}$',
      why: [
        'どの場合も同じ起こりやすさだから、個数の割合がそのまま起こりやすさになる。',
        '同じ色の玉も1つずつ区別する（赤1、赤2）。区別しないと起こりやすさがそろわない。',
      ],
      figure: grid(6, (a, b) => a + b === 7, '2個のさいころの表で和が7のマス'),
      ng: 'さいころ2個の和は $2$〜$12$ の $11$ 通りだから、和が $7$ は $\\frac{1}{11}$',
      ok: '$36$ 通りの表で数える。和が $7$ は $6$ 通りで $\\frac{1}{6}$',
    },
    {
      title: '戻す・戻さない・同時',
      formula: '$n$ 個から2回: 戻すと $n \\times n$、戻さないと $n(n-1)$、同時に2個は $\\frac{n(n-1)}{2}$',
      why: ['戻さないと2回目の候補が1つ減る。同時に取るときは順番の区別がないので、$2$ 通りの並びを1つにまとめる。'],
      ng: '分母は順番ありで数え、分子は順番なしで数える',
      ok: '分母と分子を同じ数え方にそろえる',
    },
    {
      title: '「少なくとも」は余事象',
      formula: '（少なくとも1つ起こる確率） $= 1 -$（1つも起こらない確率）',
      why: ['「少なくとも1つ」と「1つもない」は、どちらか一方だけが必ず起こる。合わせると $1$。'],
      ng: '「1個だけ」の場合しか数えない',
      ok: '反対の「すべて〜でない」を数えて $1$ から引く',
    },
  ],
  examples: [
    {
      title: '同時に2個',
      difficulty: 1,
      prompt: '赤玉2個、白玉3個から同時に2個取り出すとき、2個が同じ色である確率を求めよ。',
      steps: ['玉を区別すると全部で $\\frac{5 \\times 4}{2} = 10$ 通り。', '赤2個は $1$ 通り、白2個は $3$ 通り。', '$\\frac{4}{10} = \\frac{2}{5}$'],
    },
    {
      title: '余事象',
      difficulty: 1,
      prompt: '2個のさいころを投げて、少なくとも1つが $5$ 以上になる確率を求めよ。',
      steps: ['反対は「両方とも $4$ 以下」。$4 \\times 4 = 16$ 通り。', '$1 - \\frac{16}{36} = \\frac{5}{9}$'],
    },
  ],
  generators: [
    {
      id: 'dice',
      title: 'さいころ2個',
      level: 'practice',
      difficulty: 1,
      drill: 'probability-basic:dice-sum-diff',
      make: (rng) => {
        const mode = range(rng, 0, 2);
        const t = mode === 0 ? range(rng, 2, 12) : mode === 1 ? range(rng, 0, 5) : pick([4, 6, 12], rng);
        const c = count((a, b) => (mode === 0 ? a + b === t : mode === 1 ? Math.abs(a - b) === t : a * b === t));
        const what = ['和', '差', '積'][mode]!;
        return {
          prompt: `大小2個のさいころを投げるとき、出る目の${what}が $${t}$ になる確率を求めよ。`,
          fields: [val('確率', frac(c, 36))],
          hints: ['6×6の表で考える。', '全部で $36$ 通り。条件に合うマス目をもれなく数える。'],
          solution: [`あてはまるのは $${c}$ 通り。`, prob36(c)],
          params: { mode, t },
        };
      },
    },
    {
      id: 'balls',
      title: '玉を同時に取り出す',
      level: 'practice',
      difficulty: 2,
      drill: 'probability-basic:ball-draw',
      make: (rng) => {
        const r = range(rng, 2, 5);
        const w = range(rng, 2, 5);
        const same = rng() < 0.5;
        const fav = same ? C2(r) + C2(w) : r * w;
        return {
          prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個が入った袋から同時に2個取り出すとき、2個が${same ? '同じ色' : '異なる色'}である確率を求めよ。`,
          fields: [val('確率', frac(fav, C2(r + w)))],
          hints: ['同じ色の玉も区別して数える。', '2個の組は順番を区別しない。全部の組の数を先に数える。'],
          solution: [
            `全部で $${C2(r + w)}$ 通り。`,
            `あてはまるのは $${fav}$ 通り。`,
            `よって確率は $\\frac{${fav}}{${C2(r + w)}}${gcd(fav, C2(r + w)) > 1 ? ` = ${tex(frac(fav, C2(r + w)))}` : ''}$`,
          ],
          params: { r, w, same: same ? 1 : 0 },
        };
      },
    },
    {
      id: 'replace',
      title: '戻す・戻さない',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const r = range(rng, 1, 5);
        const w = range(rng, 1, 5);
        const back = rng() < 0.5;
        const n = r + w;
        const fav = r * w;
        const total = back ? n * n : n * (n - 1);
        return {
          prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個の袋から玉を1個取り出し、${back ? '袋に戻してから' : '戻さずに'}もう1個取り出す。1個目が赤、2個目が白である確率を求めよ。`,
          fields: [val('確率', frac(fav, total))],
          hints: ['2回目の玉の総数がいくつかを考える。', '「1個目の選び方 $\\times$ 2個目の選び方」で、全体と条件に合う場合を数える。'],
          solution: [
            `全部で $${times(n, back ? n : n - 1)}$ 通り、あてはまるのは $${times(r, w)}$ 通り。`,
            `確率は $\\frac{${fav}}{${total}}${gcd(fav, total) > 1 ? ` = ${tex(frac(fav, total))}` : ''}$`,
          ],
          params: { r, w, back: back ? 1 : 0 },
        };
      },
    },
    {
      id: 'at-least',
      title: '少なくとも1つ',
      level: 'applied',
      difficulty: 2,
      drill: 'probability-basic:complement-event',
      make: (rng) => {
        const r = range(rng, 2, 5);
        const w = range(rng, 2, 6);
        const n = r + w;
        return {
          prompt: `赤玉 $${r}$ 個、白玉 $${w}$ 個から同時に2個取り出すとき、少なくとも1個が赤玉である確率を求めよ。`,
          fields: [val('確率', frac(C2(n) - C2(w), C2(n)))],
          hints: ['反対は「2個とも白」。', '確率は $1 -$（2個とも白の確率）。'],
          solution: [
            `2個とも白は $\\frac{${C2(w)}}{${C2(n)}}$`,
            `よって $1 - \\frac{${C2(w)}}{${C2(n)}} = ${tex(frac(C2(n) - C2(w), C2(n)))}$`,
          ],
          params: { r, w },
        };
      },
    },
    {
      id: 'multiple',
      title: '式の値の条件',
      level: 'applied',
      difficulty: 2,
      drill: 'probability-basic:dice-multiple',
      make: (rng) => {
        const k = range(rng, 2, 4);
        const d = range(rng, 3, 5);
        const c = count((a, b) => (k * a + b) % d === 0);
        return {
          prompt: `大小2個のさいころの目をそれぞれ $a, b$ とするとき、$${k}a + b$ が $${d}$ の倍数になる確率を求めよ。`,
          fields: [val('確率', frac(c, 36))],
          hints: ['$a$ を1つ決めるごとに、条件に合う $b$ を数える。', '$36$ 通りのうち何通りかを数え、約分できるときは約分する。'],
          solution: [`あてはまる組は $${c}$ 通り。`, prob36(c)],
          params: { k, d },
        };
      },
    },
    {
      id: 'distance',
      title: '座標平面と確率',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const radius = range(rng, 2, 8);
        const c = count((a, b) => a * a + b * b <= radius * radius);
        return {
          prompt: `大小2個のさいころの目を $a, b$ とし、点 $P(a, b)$ をとる。原点 $O$ と $P$ の距離が $${radius}$ 以下になる確率を求めよ。`,
          fields: [val('確率', frac(c, 36))],
          hints: ['$OP^2 = a^2 + b^2$。', `$a^2 + b^2 \\leqq ${radius * radius}$ を表で調べる。`],
          solution: [`あてはまる点は $${c}$ 個。`, prob36(c)],
          params: { radius },
        };
      },
    },
    {
      id: 'walk',
      title: '正多角形の頂点を動く点',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const sides = range(rng, 3, 8);
        const goal = range(rng, 0, sides - 1);
        const c = count((a, b) => (a + b) % sides === goal);
        const name = 'ABCDEFGH'.slice(0, sides);
        return {
          prompt: `正${sides}角形の頂点を順に $${name.split('').join(', ')}$ とする。点 $P$ は $A$ を出発し、さいころを2回投げて出た目の和だけ頂点を順に進む。$P$ が頂点 $${name[goal]}$ で止まる確率を求めよ。`,
          fields: [val('確率', frac(c, 36))],
          hints: [`和を $${sides}$ で割った余りを考える。`, '2つのさいころの和は $2$ から $12$。和ごとの場合の数を表にする。'],
          solution: [`和を $${sides}$ で割った余りが $${goal}$ のとき。`, prob36(c)],
          params: { sides, goal },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-coins',
      title: '硬貨3枚',
      level: 'practice',
      difficulty: 1,
      prompt: '3枚の硬貨を同時に投げるとき、2枚が表で1枚が裏になる確率を求めよ。',
      fields: [val('確率', frac(3, 8))],
      hints: ['硬貨を区別して全部で $2^3$ 通り。', '裏になる1枚がどれかで場合分けする。'],
      solution: ['表表裏、表裏表、裏表表の $3$ 通り。', '$\\frac{3}{8}$'],
      params: {},
    },
    {
      id: 'b-line',
      title: '直線上にある確率',
      level: 'applied',
      difficulty: 2,
      prompt: '大小2個のさいころの目を $a, b$ とするとき、点 $(a, b)$ が直線 $y = 2x - 3$ 上にある確率を求めよ。',
      fields: [val('確率', frac(1, 12))],
      hints: ['$b = 2a - 3$ を満たす組を数える。', '$b$ が $1$ から $6$ に入る $a$ だけを選ぶ。'],
      solution: ['$(2,1), (3,3), (4,5)$ の $3$ 通り。', '$\\frac{3}{36} = \\frac{1}{12}$'],
      params: {},
    },
    {
      id: 'b-roots',
      title: '整数の解をもつ確率',
      level: 'applied',
      difficulty: 3,
      prompt: '大小2個のさいころの目を $a, b$ とするとき、2次方程式 $x^2 - ax + b = 0$ が整数の解をもつ確率を求めよ。',
      fields: [val('確率', frac(7, 36))],
      hints: ['解を $p, q$ とすると $a = p + q$、$b = pq$。', '$1 \\leqq p + q \\leqq 6$、$1 \\leqq pq \\leqq 6$ となる正の整数の組を調べる。'],
      solution: [
        '2つの解を $p, q$（$p \\leqq q$）とすると $a = p + q$、$b = pq$。片方の解が整数ならもう片方も整数で、$a, b > 0$ なのでどちらも正。',
        '$a, b$ はさいころの目なので $p + q \\leqq 6$、$pq \\leqq 6$。あてはまるのは $(p,q) = (1,1),(1,2),(1,3),(1,4),(1,5),(2,2),(2,3)$ の7組で、$(a,b)$ はそれぞれ1通り。',
        '$\\frac{7}{36}$',
      ],
      params: {},
    },
  ],
};

export default unit;
