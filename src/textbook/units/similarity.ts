import type { UnitDef } from '../types';
import { choice, frac, gcd, geom, pick, range, val, equals, times } from '../lib';

/** DE∥BC の三角形。names は辺 AB, AC 上の点の名前 */
const pyramid = (k: number, [d, e]: [string, string] = ['D', 'E']) =>
  geom({
    points: { A: [3, 7], B: [0, 0], C: [10, 0], [d]: [3 - 3 * k, 7 - 7 * k], [e]: [3 + 7 * k, 7 - 7 * k] },
    segments: ['AB', 'BC', 'CA', [d, e]],
    alt: `三角形ABCで辺BCに平行な線分${d}${e}`,
  });

/** AB∥DC の砂時計型。長い方の辺を長く描く */
const sandglass = (ab: number, cd: number) => {
  // 短い方は長い方の 45〜80%（差が小さくても見分けられ、極端にもつぶれない）
  const short = 10 * Math.min(0.8, Math.max(0.45, Math.min(ab, cd) / Math.max(ab, cd)));
  const [top, bottom] = ab < cd ? [short, 10] : [10, short];
  const t = top / (top + bottom);
  const A: [number, number] = [(10 - top) / 2 - 1, 6];
  const C: [number, number] = [(10 + bottom) / 2, 0];
  return geom({
    points: {
      A,
      B: [A[0] + top, 6],
      C,
      D: [C[0] - bottom, 0],
      O: [A[0] + t * (C[0] - A[0]), 6 - 6 * t],
    },
    segments: ['AB', 'CD', 'AC', 'BD'],
    alt: 'AB∥DCで対角線が点Oで交わる図',
  });
};

/** 平行四辺形 ABCD と、辺 BC 上の点 E、BD と AE の交点 P */
const parallelogram = (m: number, n: number) => {
  const e = m / (m + n);
  const L = m + n;
  const t = L / (L + m);
  return geom({
    points: { A: [2, 6], B: [0, 0], C: [10, 0], D: [12, 6], E: [10 * e, 0], P: [12 * (1 - t), 6 * (1 - t)] },
    segments: ['AB', 'BC', 'CD', 'DA', 'AE', 'BD'],
    alt: '平行四辺形ABCDの辺BC上の点Eと、AEと対角線BDの交点P',
  });
};

const unit: UnitDef = {
  id: 'similarity',
  phase: 'phase0',
  order: 8,
  title: '相似と面積比',
  summary: '相似条件、平行線と線分比、相似比の2乗と底辺比の使い分け',
  drill: ['geometry-ratio:similar-area', 'geometry-ratio:base-area-ratio'],
  lessons: [
    {
      title: '平行線があれば相似がある',
      formula: '$DE ∥ BC$ なら $AD : AB = AE : AC = DE : BC$',
      why: [
        '平行線の同位角は等しいので、$△ADE$ と $△ABC$ は2組の角がそれぞれ等しい。',
        '相似な図形は拡大・縮小の関係なので、対応する辺の比はすべて同じ。',
      ],
      figure: pyramid(0.6),
      ng: '$AD : DB = DE : BC$ とする',
      ok: '辺の全体どうしを比べる。$AD : AB = DE : BC$',
    },
    {
      title: '相似比 m:n なら面積比は m²:n²',
      formula: '相似な図形の面積比は相似比の2乗',
      why: ['相似な三角形は底辺も高さも $\\frac{n}{m}$ 倍になる。面積は底辺×高さなので2回かかる。'],
      ng: '高さが共通なだけの三角形にも2乗を使う',
      ok: '先に「相似」か「高さが共通」かを判定する',
    },
    {
      title: '高さが共通なら底辺の比',
      formula: '頂点を共有し底辺が同じ直線上にある2つの三角形の面積比 $=$ 底辺の比',
      why: ['面積 $= \\frac{1}{2} \\times$ 底辺 $\\times$ 高さ。高さが同じなら底辺の長さだけで決まる。'],
      figure: geom({
        points: { A: [4, 6], B: [0, 0], C: [10, 0], D: [4, 0] },
        segments: ['AB', 'BC', 'CA', 'AD'],
        shade: [['A', 'B', 'D']],
        lengths: [['B', 'D', '2'], ['D', 'C', '3']],
        alt: '頂点Aを共有し底辺の比が2対3の2つの三角形',
      }),
      ng: '$BD : DC = 2 : 3$ のとき $△ABD : △ADC = 4 : 9$',
      ok: '$△ABD : △ADC = 2 : 3$',
    },
  ],
  examples: [
    {
      title: '砂時計型と面積比のリレー',
      difficulty: 2,
      prompt: '平行四辺形 $ABCD$ の辺 $BC$ 上に $BE : EC = 3 : 2$ の点 $E$ がある。$BD$ と $AE$ の交点を $P$ とする。$△PBE = 9$ cm$^2$ のとき、平行四辺形の面積を求めよ。',
      figure: parallelogram(3, 2),
      steps: [
        '$AD ∥ BE$ より $△PAD$ ∽ $△PEB$。$AP : PE = AD : BE = 5 : 3$',
        '$△PBA$ は $△PBE$ と高さが共通: $9 \\times \\frac{5}{3} = 15$',
        '$△PAD$ は $△PEB$ と相似: $9 \\times \\frac{25}{9} = 25$',
        '$△ABD = 40$ なので平行四辺形は $80$ cm$^2$。',
      ],
    },
    {
      title: '高さの違いを見抜く',
      difficulty: 1,
      prompt: '$△ABC$ で辺 $BC$ 上に $BD : DC = 2 : 3$ の点 $D$ がある。$△ABD = 8$ cm$^2$ のとき $△ADC$ を求めよ。',
      steps: ['頂点 $A$ が共通で、底辺は同じ直線上。高さは等しい。', '$△ADC = 8 \\times \\frac{3}{2} = 12$ cm$^2$'],
    },
  ],
  generators: [
    {
      id: 'parallel',
      title: '平行線と線分の長さ',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const ad = range(rng, 2, 8);
        const db = range(rng, 1, 6);
        const t = range(rng, 1, 4);
        const bc = (ad + db) * t;
        return {
          prompt: `$DE ∥ BC$、$AD = ${ad}$、$DB = ${db}$、$BC = ${bc}$ のとき、$DE$ の長さを求めよ。`,
          figure: pyramid(ad / (ad + db)),
          fields: [val('DE', ad * t)],
          hints: ['$AD : AB = DE : BC$。$AB$ は $AD + DB$。', '対応する辺は $AD$ と $AB$。$AD : DB$ の比をそのまま使わない。'],
          solution: [`$${ad} : ${ad + db} = DE : ${bc}$`, `$DE = ${ad * t}$`],
          params: { ad, db, bc },
        };
      },
    },
    {
      id: 'sandglass',
      title: '砂時計型',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const ab = range(rng, 2, 9);
        let cd = range(rng, 3, 15);
        if (cd === ab) cd += 1;
        const k = range(rng, 1, 5);
        const ao = ab * k;
        return {
          prompt: `$AB ∥ DC$ で、$AC$ と $BD$ の交点を $O$ とする。$AB = ${ab}$、$DC = ${cd}$、$AO = ${ao}$ のとき、$OC$ の長さを求めよ。`,
          figure: sandglass(ab, cd),
          fields: [val('OC', cd * k)],
          hints: ['$△OAB$ ∽ $△OCD$。', '$A$ と $C$、$B$ と $D$ が対応する。$AO : OC = AB : CD$。'],
          solution: [`$AO : OC = AB : CD$`, `$${ao} : OC = ${ab} : ${cd}$ より $OC = ${cd * k}$`],
          params: { ab, cd, ao },
        };
      },
    },
    {
      id: 'area-ratio',
      title: '相似と面積',
      level: 'practice',
      difficulty: 1,
      drill: 'geometry-ratio:similar-area',
      make: (rng) => {
        const [m, n] = pick([[2, 3], [1, 2], [3, 4], [2, 5], [3, 5], [1, 3], [4, 5]] as const, rng);
        const k = range(rng, 1, 6);
        return {
          prompt: `$△ABC$ ∽ $△DEF$ で、相似比は $${m} : ${n}$ である。$△ABC = ${m * m * k}$ cm$^2$ のとき、$△DEF$ の面積を求めよ。`,
          fields: [val('△DEF', n * n * k, 'cm²')],
          hints: ['面積比は相似比の2乗。', '$△ABC : △DEF = m^2 : n^2$ の比の式を立てる。'],
          solution: [`面積比は $${m * m} : ${n * n}$`, `$△DEF = ${n * n * k}$ cm$^2$`],
          params: { m, n, s: m * m * k },
        };
      },
    },
    {
      id: 'base-ratio',
      title: '高さが共通な面積比',
      level: 'practice',
      difficulty: 1,
      drill: 'geometry-ratio:base-area-ratio',
      make: (rng) => {
        const m = range(rng, 1, 6);
        let n = range(rng, 1, 7);
        if (n === m) n += 1;
        const k = range(rng, 2, 9);
        return {
          prompt: `$△ABC$ の辺 $BC$ 上に $BD : DC = ${m} : ${n}$ の点 $D$ がある。$△ABC = ${(m + n) * k}$ cm$^2$ のとき、$△ADC$ の面積を求めよ。`,
          fields: [val('△ADC', n * k, 'cm²')],
          hints: ['全体は底辺で何個分か。', '高さが共通な三角形の面積比は、底辺の比に等しい。'],
          solution: [`$△ADC = ${(m + n) * k} \\times \\frac{${n}}{${m + n}}$`, `$= ${n * k}$ cm$^2$`],
          params: { m, n, s: (m + n) * k },
        };
      },
    },
    {
      id: 'relay',
      title: '平行四辺形の面積比リレー',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const [m, n] = pick([[3, 2], [2, 1], [1, 1], [3, 1], [1, 2], [2, 3], [4, 1], [1, 3]] as const, rng);
        const k = range(rng, 1, 5);
        const pbe = m * m * k;
        const L = m + n;
        const total = 2 * (m * L * k + L * L * k);
        return {
          prompt: `平行四辺形 $ABCD$ の辺 $BC$ 上に $BE : EC = ${m} : ${n}$ の点 $E$ がある。$BD$ と $AE$ の交点を $P$ とする。$△PBE = ${pbe}$ cm$^2$ のとき、平行四辺形 $ABCD$ の面積を求めよ。`,
          figure: parallelogram(m, n),
          fields: [val('平行四辺形', total, 'cm²')],
          hints: ['$AD ∥ BC$ の砂時計型を使う。', '$△ABD = △PBA + △PAD$。'],
          solution: [
            `$AP : PE = AD : BE = ${L} : ${m}$`,
            `$△PBA = ${equals(times(pbe, m === 1 ? L : `\\frac{${L}}{${m}}`), m * L * k)}$`,
            `$△PAD = ${equals(times(pbe, m === 1 ? L * L : `\\frac{${L * L}}{${m * m}}`), L * L * k)}$`,
            `平行四辺形 $= 2 \\times △ABD = ${total}$ cm$^2$`,
          ],
          params: { m, n, pbe },
        };
      },
    },
    {
      id: 'trapezoid',
      title: '台形の対角線と面積',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        let a = 0;
        let b = 0;
        while (a >= b || gcd(a, b) !== 1) {
          a = range(rng, 1, 5);
          b = range(rng, 2, 7);
        }
        const k = range(rng, 1, 5);
        return {
          prompt: `$AD ∥ BC$ の台形 $ABCD$ で $AD : BC = ${a} : ${b}$。対角線の交点を $P$ とする。$△PAD = ${a * a * k}$ cm$^2$ のとき、台形の面積を求めよ。`,
          fields: [val('台形', (a + b) * (a + b) * k, 'cm²')],
          hints: ['4つの三角形に分けて考える。', '$△PAD$ ∽ $△PCB$。残りの2つは、底辺の比 $AP : PC$ から出す。'],
          solution: [
            `$△PBC = ${b * b * k}$（相似比の2乗）`,
            `$△PAB = △PCD = ${a * b * k}$（底辺比）`,
            `合計 $${(a + b) * (a + b) * k}$ cm$^2$`,
          ],
          params: { a, b, s: a * a * k },
        };
      },
    },
    {
      id: 'proof-shared',
      title: '共通な角を使う相似の証明',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        // AD = t·u²、AB = t·v² にすると AC = t·u·v が整数になる
        const u = range(rng, 1, 4);
        const v = u + range(rng, 1, 3);
        const t = range(rng, 1, 4);
        const ad = t * u * u;
        const ab = t * v * v;
        const ac = t * u * v;
        const ac2 = ac * ac;
        return {
          prompt: `$△ABC$ の辺 $AB$ 上に点 $D$ があり、$∠ACD = ∠ABC$ である。$AB = ${ab}$、$AD = ${ad}$ のとき、$△ABC$ ∽ $△ACD$ を示して $AC$ を求めよ。`,
          fields: [
            choice('ア（2つの三角形で重なる角）', ['共通な角 ∠CAD', '対頂角 ∠ADC', '同位角 ∠ACB'], '共通な角 ∠CAD'),
            choice('イ（仮定の角）', ['∠ABC = ∠ACD', '∠ACB = ∠ACD', '∠ABC = ∠CAD'], '∠ABC = ∠ACD'),
            choice('ウ（相似条件）', ['2組の角がそれぞれ等しい', '2つの角が共通', '2組の辺の比が等しい'], '2組の角がそれぞれ等しい'),
            val('AC', ac),
          ],
          proof: {
            model: [
              '$△ABC$ と $△ACD$ において、',
              '共通な角なので $∠BAC = ∠CAD$ …①',
              '仮定より $∠ABC = ∠ACD$ …②',
              '①、②より、2組の角がそれぞれ等しいので $△ABC$ ∽ $△ACD$',
              `対応する辺の比は等しいので $AB : AC = AC : AD$。$AC^2 = ${ac2}$、$AC > 0$ より $AC = ${ac}$`,
            ],
            checklist: ['重なる角を「共通な角」と書いた', '頂点の対応順が合っている', '辺の比を対応順に立てた'],
          },
          hints: ['2つの三角形を同じ向きに描き直す。', '対応は $A - A$、$B - C$、$C - D$。'],
          solution: [
            '$∠BAC = ∠CAD$（共通な角）と $∠ABC = ∠ACD$（仮定）より、2組の角がそれぞれ等しいので $△ABC$ ∽ $△ACD$。',
            `$AB : AC = AC : AD$ より $AC^2 = ${equals(times(ab, ad), ac2)}$。$AC > 0$ なので $AC = ${ac}$`,
            `よって ア は「共通な角 ∠CAD」、イ は「∠ABC = ∠ACD」、ウ は「2組の角がそれぞれ等しい」、$AC = ${ac}$`,
          ],
          params: { ab, ad },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-midpoint',
      title: '中点連結定理',
      level: 'practice',
      difficulty: 2,
      prompt: '$△ABC$ の辺 $AB$、$AC$ の中点をそれぞれ $M$、$N$ とする。$BC = 14$ cm、$△AMN = 6$ cm$^2$ のとき、$MN$ の長さと台形 $MBCN$ の面積を求めよ。',
      figure: pyramid(0.5, ['M', 'N']),
      fields: [val('MN', 7, 'cm'), val('台形', 18, 'cm²')],
      hints: ['$△AMN$ ∽ $△ABC$ で相似比は $1 : 2$。', '中点連結定理で $MN$。面積比 $1 : 4$ から台形は全体の残り。'],
      solution: ['$MN = \\frac{1}{2}BC = 7$', '$△ABC = 24$ なので台形は $24 - 6 = 18$', 'よって $MN = 7$ cm、台形の面積は $18$ cm$^2$'],
      params: {},
    },
    {
      id: 'b-two-sides',
      title: '2つの分点と面積',
      level: 'applied',
      difficulty: 2,
      prompt: '$△ABC = 60$ cm$^2$ で、辺 $AB$ 上に $AD : DB = 2 : 3$ の点 $D$、辺 $AC$ 上に $AE : EC = 3 : 1$ の点 $E$ をとる。$△ADE$ の面積を求めよ。',
      fields: [val('△ADE', 18, 'cm²')],
      hints: ['まず $△ADC$、次に $△ADE$。どちらも高さが共通。', '$△ADC$ は全体の $\\frac{2}{5}$。そのうち $AE : AC$ の分だけが $△ADE$。'],
      solution: ['$△ADC = 60 \\times \\frac{2}{5} = 24$', '$△ADE = 24 \\times \\frac{3}{4} = 18$'],
      params: {},
    },
    {
      id: 'b-trapezoid-line',
      title: '台形内の平行線',
      level: 'applied',
      difficulty: 2,
      prompt: '$AD ∥ BC$ の台形 $ABCD$ で $AD = 3$、$BC = 9$。対角線の交点 $P$ を通り $BC$ に平行な直線が辺 $AB$、$DC$ と交わる点を $E$、$F$ とする。$EF$ の長さを求めよ。',
      fields: [val('EF', frac(9, 2))],
      hints: ['$AP : PC = 1 : 3$。', '$EP$ と $PF$ を別々に求める。'],
      solution: ['$EP = 9 \\times \\frac{1}{4} = \\frac{9}{4}$', '$PF = \\frac{9}{4}$ なので $EF = \\frac{9}{2}$'],
      params: {},
    },
    {
      id: 'b-cevians',
      title: '2本の線分の交点と面積',
      level: 'applied',
      difficulty: 3,
      prompt: '$△ABC$ の辺 $AB$ 上に $AD : DB = 1 : 2$ の点 $D$、辺 $AC$ 上に $AE : EC = 3 : 1$ の点 $E$ をとり、$BE$ と $CD$ の交点を $P$ とする。$BP : PE$ を求めよ。また、$△ABC = 45$ cm$^2$ のとき $△PBC$ の面積を求めよ。',
      figure: geom({
        points: { A: [3, 8], B: [0, 0], C: [10, 0], D: [2, 16 / 3], E: [8.25, 2], P: [22 / 3, 16 / 9] },
        segments: ['AB', 'BC', 'CA', 'BE', 'CD'],
        alt: '三角形ABCで線分BEとCDが点Pで交わる図',
      }),
      fields: [{ type: 'ratio', label: 'BP : PE', answer: [8, 1] }, val('△PBC', 10, 'cm²')],
      hints: ['点 $E$ を通り $CD$ に平行な線を引き、$AB$ との交点を考える。', '$BP : PE$ が分かれば、$△PBC$ は $△EBC$ のうち $BP : BE$ の分。'],
      solution: [
        '$E$ を通り $CD$ に平行な直線と $AB$ の交点を $F$ とすると $AF : FD = AE : EC = 3 : 1$',
        '$AD = 4k$ とすると $DB = 8k$、$FD = k$。$BP : PE = BD : DF = 8 : 1$',
        '$△EBC = 45 \\times \\frac{1}{4} = \\frac{45}{4}$、$△PBC = \\frac{45}{4} \\times \\frac{8}{9} = 10$',
        'よって $BP : PE = 8 : 1$、$△PBC = 10$ cm$^2$',
      ],
      params: {},
    },
  ],
};

export default unit;
