import type { UnitDef } from '../types';
import { frac, gcd, linear, nonZero, pick, range, tape, term, val } from '../lib';

/** ax + by の表示 */
const lhs = (a: number, b: number) => `${term(a, 'x', true)}${term(b, 'y')}`;

const unit: UnitDef = {
  id: 'equations-speed',
  phase: 'phase0',
  order: 5,
  title: '連立方程式と速さの文章題',
  summary: '加減法・代入法、道のり・速さ・時間の立式、出会いと追いつき',
  drill: ['linear-speed:elim-one-step', 'linear-speed:pond-meet-catch', 'linear-speed:speed-time-eq'],
  lessons: [
    {
      title: '文字を1つ消す',
      formula: '係数の絶対値をそろえて足すか引く（加減法）。$y = \\ldots$ の形ならそのまま代入する',
      why: [
        '2つの式はどちらも成り立つ等式なので、辺どうしを足しても引いても等式のまま。',
        '文字が1つになれば1次方程式として解ける。',
      ],
      ng: '引くときに右辺や2項目の符号を変え忘れる',
      ok: '同じ符号なら引く、違う符号なら足す。引くときは全部の項にかっこ',
    },
    {
      title: '道のり = 速さ × 時間',
      formula: '時間 $=$ 道のり $\\div$ 速さ。単位（m と分、km と時）を先にそろえる',
      why: [
        '分速 $80$ m は $1$ 分で $80$ m 進むこと。$t$ 分なら $t$ 個分で $80t$ m。',
        '時間を $t$ とおくと分数が出ない式になることが多い。',
      ],
      figure: tape(
        [
          { label: '道のり（歩き＋走り）', parts: [{ size: 3, text: '80t', shade: true }, { size: 5, text: '200(18−t)' }] },
          { label: '時間', parts: [{ size: 3, text: 't 分', shade: true }, { size: 5, text: '18−t 分' }] },
        ],
        '歩いた区間と走った区間の線分図',
      ),
      ng: '道のりの文字と時間の文字に同じ記号を使う',
      ok: '何を $x$ にしたかを1行で書いてから式を立てる',
    },
    {
      title: '池の周りは「和」と「差」',
      formula: '反対向きに出会う: 2人の道のりの和 $=$ 1周。同じ向きに追いつく: 差 $=$ 1周',
      why: [
        '反対向きなら2人の進んだ分を合わせて1周になる。',
        '同じ向きなら速い方が1周分多く進んだときに、後ろから追いつく。',
      ],
      ng: '追いつくときも速さを足す',
      ok: '出会いは $(x+y)t =$ 1周、追いつきは $(x-y)t =$ 1周',
    },
  ],
  examples: [
    {
      title: '時間をおいて立式',
      difficulty: 2,
      prompt: '$2400$ m の道を、はじめは分速 $80$ m で歩き、途中から分速 $200$ m で走ると $18$ 分かかった。歩いた道のりを求めよ。',
      steps: ['歩いた時間を $t$ 分とする。走った時間は $18 - t$ 分。', '$80t + 200(18-t) = 2400$', '$-120t = -1200$ より $t = 10$', '歩いた道のりは $80 \\times 10 = 800$ m'],
    },
    {
      title: '池の周り',
      difficulty: 2,
      prompt: '1周 $1500$ m の池を、A と B が同時に出発する。反対向きだと $5$ 分で出会い、同じ向きだと $15$ 分で A が B に追いつく。2人の分速を求めよ。',
      steps: ['A を分速 $x$ m、B を分速 $y$ m とする（$x > y$）。', '$5(x+y) = 1500$ より $x + y = 300$', '$15(x-y) = 1500$ より $x - y = 100$', '足して $2x = 400$。$x = 200$、$y = 100$'],
    },
  ],
  generators: [
    {
      id: 'elimination',
      title: '加減法',
      level: 'practice',
      difficulty: 1,
      drill: 'linear-speed:elim-one-step',
      make: (rng) => {
        const x = range(rng, -6, 8);
        const y = range(rng, -6, 8);
        const a = range(rng, 1, 5);
        const b = range(rng, 1, 5);
        const c = range(rng, 1, 5);
        const d = -range(rng, 1, 5);
        const e = a * x + b * y;
        const f = c * x + d * y;
        // y の係数の最小公倍数にそろえる
        const m1 = -d / gcd(b, -d);
        const m2 = b / gcd(b, -d);
        const reducedA = a * m1 + c * m2;
        const reducedE = e * m1 + f * m2;
        const how =
          m1 === 1 && m2 === 1
            ? '2つの式をそのまま足すと $y$ が消える。'
            : m1 === 1
              ? `2つ目を $${m2}$ 倍して、1つ目に足すと $y$ が消える。`
              : m2 === 1
                ? `1つ目を $${m1}$ 倍して、2つ目に足すと $y$ が消える。`
                : `1つ目を $${m1}$ 倍、2つ目を $${m2}$ 倍して足すと $y$ が消える。`;
        return {
          prompt: `連立方程式を解け。\n$${lhs(a, b)} = ${e}$\n$${lhs(c, d)} = ${f}$`,
          fields: [val('x =', x), val('y =', y)],
          hints: ['$y$ の係数の符号が逆なので、そろえて足す。', '消したい文字の係数の絶対値を、何倍かしてそろえる。'],
          solution: [
            how,
            reducedA === 1 || reducedE === 0 ? `$x = ${x}$` : `$${reducedA}x = ${reducedE}$ より $x = ${x}$`,
            `1つ目の式に代入して $y = ${y}$`,
            `よって $x = ${x}$、$y = ${y}$`,
          ],
          params: { a, b, c, d, e, f },
        };
      },
    },
    {
      id: 'substitution',
      title: '代入法',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const x = range(rng, -6, 8);
        const m = nonZero(rng, -4, 4);
        const k = range(rng, -7, 7);
        const y = m * x + k;
        const a = range(rng, 1, 5);
        const b = nonZero(rng, -3, 3);
        if (a + b * m === 0) return unit.generators[1]!.make(rng);
        const e = a * x + b * y;
        return {
          prompt: `連立方程式を解け。\n$y = ${linear(m, k)}$\n$${lhs(a, b)} = ${e}$`,
          fields: [val('x =', x), val('y =', y)],
          hints: ['1つ目の右辺をかっこに入れて代入する。', '$x$ だけの方程式になったら解き、1つ目の式に戻して $y$ を出す。'],
          solution: [
            `$${a === 1 ? '' : a}x ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}(${linear(m, k)}) = ${e}$`,
            a + b * m === 1 || e === b * k
              ? `整理して $x = ${x}$`
              : `整理して $${a + b * m === -1 ? '-' : a + b * m}x = ${e - b * k}$ より $x = ${x}$`,
            `1つ目の式に代入して $y = ${y}$`,
            `よって $x = ${x}$、$y = ${y}$`,
          ],
          params: { m, k, a, b, e },
        };
      },
    },
    {
      id: 'time',
      title: '歩きと走り',
      level: 'practice',
      difficulty: 2,
      drill: 'linear-speed:speed-time-eq',
      make: (rng) => {
        const walk = pick([50, 60, 70, 80], rng);
        const run = pick([150, 160, 180, 200], rng);
        const t = range(rng, 4, 20);
        const u = range(rng, 3, 15);
        const total = t + u;
        const dist = walk * t + run * u;
        return {
          prompt: `家から駅まで $${dist}$ m ある。はじめは分速 $${walk}$ m で歩き、途中から分速 $${run}$ m で走ったら、合わせて $${total}$ 分かかった。歩いた時間と走った時間を求めよ。`,
          fields: [val('歩いた時間', t, '分'), val('走った時間', u, '分')],
          hints: ['時間の合計と道のりの合計で式を2本作る。', '歩いた時間を $t$、走った時間を $u$ とする。道のりは「速さ $\\times$ 時間」。'],
          solution: [
            `$t + u = ${total}$ …①、$${walk}t + ${run}u = ${dist}$ …②`,
            `② から ① の $${walk}$ 倍を引くと $${run - walk}u = ${dist - walk * total}$`,
            `$u = ${u}$、① より $t = ${t}$`,
          ],
          params: { walk, run, total, dist },
        };
      },
    },
    {
      id: 'pond',
      title: '出会いと追いつき',
      level: 'applied',
      difficulty: 2,
      drill: 'linear-speed:pond-meet-catch',
      make: (rng) => {
        const meet = range(rng, 3, 8);
        const ratioK = pick([2, 3, 4, 5], rng);
        const overtake = meet * ratioK;
        const unitV = range(rng, 2, 8) * 5;
        // x + y = L/meet, x - y = L/overtake
        const lap = 2 * unitV * overtake;
        const x = (lap / meet + lap / overtake) / 2;
        const y = (lap / meet - lap / overtake) / 2;
        return {
          prompt: `1周 $${lap}$ m のコースを A と B が同時に出発する。反対向きに進むと $${meet}$ 分後に初めて出会い、同じ向きに進むと $${overtake}$ 分後に A が B を初めて追いこす。2人の分速を求めよ。`,
          fields: [val('A の分速', x, 'm'), val('B の分速', y, 'm')],
          hints: ['出会いは道のりの和、追いつきは道のりの差が1周。', 'A の分速を $x$、B の分速を $y$ とし、「速さの和・差 $=$ 1周 $\\div$ 時間」と表す。'],
          solution: [
            `$x + y = ${lap / meet}$ …①、$x - y = ${lap / overtake}$ …②`,
            `① と ② を足すと $2x = ${2 * x}$ より $x = ${x}$`,
            `① に代入して $y = ${y}$`,
            `よって A は分速 $${x}$ m、B は分速 $${y}$ m`,
          ],
          params: { lap, meet, overtake },
        };
      },
    },
    {
      id: 'bridge',
      title: '電車の通過',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const v = range(rng, 12, 30);
        const len = range(rng, 6, 18) * 10;
        const t1 = range(rng, 20, 50);
        const bridge = v * t1 - len;
        const t2 = t1 + range(rng, 10, 40);
        const tunnel = v * t2 - len;
        return {
          prompt: `一定の速さの列車が、長さ $${bridge}$ m の鉄橋を渡り始めてから渡り終わるまでに $${t1}$ 秒、長さ $${tunnel}$ m の鉄橋では $${t2}$ 秒かかった。列車の速さ（秒速）と長さを求めよ。`,
          fields: [val('秒速', v, 'm'), val('長さ', len, 'm')],
          hints: ['渡り始めから渡り終わりまでに先頭が進む道のりは、橋の長さ＋列車の長さ。', '速さと列車の長さを文字でおき、2つの鉄橋で式を1本ずつ作って引く。'],
          solution: [`$${t1}v = ${bridge} + L$`, `$${t2}v = ${tunnel} + L$`, `引いて $v = ${v}$、$L = ${len}$`],
          params: { bridge, tunnel, t1, t2 },
        };
      },
    },
    {
      id: 'slope',
      title: '上りと下りの往復',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const up = pick([2, 3], rng);
        const down = pick([4, 6], rng);
        const a = range(rng, 1, 4) * up;
        const b = range(rng, 1, 3) * down;
        const go = frac(a * down + b * up, up * down);
        const back = frac(a * up + b * down, up * down);
        const h = (s: { p: number; d: number }) => (s.d === 1 ? `${s.p}` : `\\frac{${s.p}}{${s.d}}`);
        return {
          prompt: `A 地点から峠を越えて B 地点まで行く。上りは時速 $${up}$ km、下りは時速 $${down}$ km で歩くと、行きは $${h(go)}$ 時間、帰りは $${h(back)}$ 時間かかった。A から峠まで、峠から B までの道のりを求めよ。`,
          fields: [val('A〜峠', a, 'km'), val('峠〜B', b, 'km')],
          hints: ['帰りは上りと下りが入れかわる。', '時間 = 道のり ÷ 速さ。'],
          solution: [`$\\frac{x}{${up}} + \\frac{y}{${down}} = ${h(go)}$`, `$\\frac{x}{${down}} + \\frac{y}{${up}} = ${h(back)}$`, `$x = ${a},\\ y = ${b}$`],
          params: { up, down, goN: go.p, goD: go.d, backN: back.p, backD: back.d },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-walk-run',
      title: 'km と時の文章題',
      level: 'practice',
      difficulty: 2,
      prompt: '$18$ km の道を、はじめは時速 $4$ km で歩き、残りを時速 $12$ km で走ると $\\frac{5}{2}$ 時間かかった。歩いた道のりを求めよ。',
      fields: [val('歩いた道のり', 6, 'km')],
      hints: ['時間の式 $\\frac{x}{4} + \\frac{18-x}{12} = \\frac{5}{2}$。', '両辺に $12$ をかけて分母をはらう。'],
      solution: ['両辺を12倍: $3x + 18 - x = 30$', '$x = 6$ km'],
      params: {},
    },
    {
      id: 'b-digits',
      title: '2けたの整数',
      level: 'applied',
      difficulty: 2,
      prompt: '2けたの自然数がある。各位の数の和は $11$ で、十の位と一の位を入れかえた数は元の数より $27$ 大きい。元の数を求めよ。',
      fields: [val('元の数', 47)],
      hints: ['十の位を $a$、一の位を $b$ とすると元の数は $10a + b$。', '入れかえた数は $10b + a$。「和」と「差」で式を2本作る。'],
      solution: ['$a + b = 11$、$(10b + a) - (10a + b) = 27$', '$b - a = 3$ より $a = 4, b = 7$', 'よって元の数は $47$'],
      params: {},
    },
    {
      id: 'b-meet-time',
      title: '出発時刻がずれる追いつき',
      level: 'applied',
      difficulty: 2,
      prompt: '弟が分速 $60$ m で家を出て $8$ 分後に、兄が分速 $180$ m の自転車で追いかけた。兄は家を出て何分後に追いつくか。また、家から何 m の地点か。',
      fields: [val('時間', 4, '分後'), val('地点', 720, 'm')],
      hints: ['追いつくとき、2人の家からの道のりは等しい。', '兄が出てから $t$ 分後とすると、弟は $t + 8$ 分歩いている。'],
      solution: ['$60(t + 8) = 180t$', '$t = 4$、道のりは $180 \\times 4 = 720$ m'],
      params: {},
    },
    {
      id: 'b-after-meet',
      title: '出会った後の時間から求める',
      level: 'applied',
      difficulty: 3,
      prompt: 'A は P 地点から Q 地点へ、B は Q 地点から P 地点へ、同時に出発してそれぞれ一定の速さで歩いた。2人が出会ってから、A は $4$ 分後に Q に着き、B は $9$ 分後に P に着いた。出発してから出会うまでの時間と、A が P から Q まで歩くのにかかった時間を求めよ。',
      fields: [val('出会うまで', 6, '分'), val('A の全体', 10, '分')],
      hints: ['出会うまでの時間を $t$ 分、A と B の分速を $a, b$ とする。', '出会った後に A が歩く道のりは、出会うまでに B が歩いた道のりと同じ。B についても同様。'],
      solution: [
        '出会うまでを $t$ 分、分速を $a, b$ とすると $4a = bt$、$9b = at$',
        '2式の辺どうしをかけると $36ab = abt^2$、$ab > 0$ より $t^2 = 36$、$t > 0$ なので $t = 6$',
        'よって出会うまで $6$ 分、A の全体は $6 + 4 = 10$ 分',
      ],
      params: {},
    },
  ],
};

export default unit;
