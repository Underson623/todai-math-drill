import type { UnitDef } from '../types';
import { geom, pick, range, root, surd, tex, frac, val } from '../lib';

const rightTriangle = (a: string, b: string, c: string) =>
  geom({
    points: { A: [0, 4], B: [6, 0], C: [0, 0] },
    segments: ['AB', 'BC', 'CA'],
    right: [['C', 'A', 'B']],
    lengths: [['B', 'C', a], ['C', 'A', b], ['A', 'B', c]],
    width: 200,
    alt: '直角三角形',
  });

const chordFig = geom({
  points: { O: [0, 0], A: [-4, -3], B: [4, -3], H: [0, -3] },
  circles: [{ c: 'O', r: 5 }],
  segments: ['AB', 'OA', 'OB'],
  dashed: ['OH'],
  right: [['H', 'O', 'B']],
  alt: '円の中心Oから弦ABに下ろした垂線OH',
});

/** x² = n の正の解。簡単にできないときは同じ式を2回書かない */
const positiveRoot = (n: number) => {
  const simple = tex(root(1, n));
  return simple === `\\sqrt{${n}}` ? simple : `\\sqrt{${n}} = ${simple}`;
};

const unit: UnitDef = {
  id: 'pythagorean',
  phase: 'phase0',
  order: 10,
  title: '三平方の定理',
  summary: '直角三角形、特別な三角形の比、高さと面積、円への利用',
  drill: ['geometry-ratio:pythagoras'],
  lessons: [
    {
      title: '直角三角形では a² + b² = c²',
      formula: '直角をはさむ2辺を $a, b$、斜辺を $c$ とすると $a^2 + b^2 = c^2$',
      why: [
        '1辺 $a+b$ の正方形の四隅に同じ直角三角形を4枚並べると、中に1辺 $c$ の正方形ができる。',
        '面積は $(a+b)^2 = 4 \\times \\frac{1}{2}ab + c^2$。整理すると $a^2 + b^2 = c^2$。',
      ],
      figure: geom({
        points: { A: [0, 0], B: [7, 0], C: [7, 7], D: [0, 7], E: [4, 0], F: [7, 4], G: [3, 7], H: [0, 3] },
        segments: ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE'],
        shade: [['E', 'F', 'G', 'H']],
        hidden: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
        lengths: [['A', 'E', 'a'], ['E', 'B', 'b'], ['E', 'F', 'c']],
        texts: [{ at: [3.5, 3.5], text: 'c²' }],
        width: 180,
        alt: '正方形の中に4つの直角三角形を並べた図',
      }),
      ng: '斜辺を確かめずに足し算する',
      ok: '直角の向かい側が斜辺。斜辺以外を求めるときは引き算',
    },
    {
      title: '2つの特別な直角三角形',
      formula: '直角二等辺三角形は $1 : 1 : \\sqrt{2}$。$30^\\circ, 60^\\circ$ の直角三角形は $1 : 2 : \\sqrt{3}$（短辺:斜辺:中辺）',
      why: ['正方形を対角線で半分にすると前者、正三角形を中線で半分にすると後者になる。'],
      figure: geom({
        points: { A: [2, 3.46], B: [0, 0], C: [4, 0], M: [2, 0] },
        segments: ['AB', 'BC', 'CA'],
        dashed: ['AM'],
        right: [['M', 'A', 'C']],
        lengths: [['B', 'M', '1'], ['A', 'B', '2'], ['A', 'M', '√3']],
        width: 180,
        alt: '正三角形を半分にした直角三角形',
      }),
      ng: '$\\sqrt{3}$ の辺を斜辺にする',
      ok: 'いちばん長いのは $2$ の辺',
    },
    {
      title: '高さは2つの直角三角形で',
      formula: '垂線 $AH$ を引き、$AH^2$ を左右2通りで表して等しいと置く',
      why: ['$△ABH$ と $△ACH$ は辺 $AH$ を共有する直角三角形。$x = BH$ の1次方程式になる（$x^2$ は消える）。'],
      ng: '$H$ が $BC$ の中点だと決めつける',
      ok: '$BH = x$、$CH = BC - x$ とおく',
    },
  ],
  examples: [
    {
      title: '3辺から面積',
      difficulty: 2,
      prompt: '$AB = 13$、$BC = 14$、$CA = 15$ の $△ABC$ の面積を求めよ。',
      steps: ['$A$ から $BC$ に垂線 $AH$。$BH = x$ とする。', '$13^2 - x^2 = 15^2 - (14 - x)^2$', '$28x = 140$ より $x = 5$。$AH = 12$', '面積 $= \\frac{1}{2} \\times 14 \\times 12 = 84$'],
    },
    {
      title: '弦と中心の距離',
      difficulty: 1,
      prompt: '半径 $5$ の円で、長さ $8$ の弦と中心の距離を求めよ。',
      figure: chordFig,
      steps: ['中心から弦への垂線は弦を2等分する。$AH = 4$', '$OH^2 = 5^2 - 4^2 = 9$', '$OH = 3$'],
    },
  ],
  generators: [
    {
      id: 'hypotenuse',
      title: '斜辺を求める',
      level: 'practice',
      difficulty: 1,
      drill: 'geometry-ratio:pythagoras',
      make: (rng) => {
        const a = range(rng, 1, 12);
        const b = range(rng, 1, 12);
        return {
          prompt: `直角をはさむ2辺が $${a}$ と $${b}$ の直角三角形の斜辺を求めよ。`,
          figure: rightTriangle(`${a}`, `${b}`, 'x'),
          fields: [val('x =', root(1, a * a + b * b))],
          hints: ['2辺の2乗を足す。', '$c^2 = a^2 + b^2$ を計算し、最後に正の平方根をとって簡単にする。'],
          solution: [`$x^2 = ${a}^2 + ${b}^2 = ${a * a + b * b}$`, `$x > 0$ なので $x = ${positiveRoot(a * a + b * b)}$`],
          params: { a, b },
        };
      },
    },
    {
      id: 'leg',
      title: '残りの辺を求める',
      level: 'practice',
      difficulty: 1,
      drill: 'geometry-ratio:pythagoras',
      make: (rng) => {
        const a = range(rng, 2, 11);
        const c = a + range(rng, 1, 6);
        return {
          prompt: `斜辺が $${c}$、他の1辺が $${a}$ の直角三角形の残りの辺を求めよ。`,
          figure: rightTriangle(`${a}`, 'x', `${c}`),
          fields: [val('x =', root(1, c * c - a * a))],
          hints: ['斜辺の2乗から引く。', '求める辺を $x$ とすると $x^2 + a^2 = c^2$。斜辺がどれかを取り違えない。'],
          solution: [`$x^2 = ${c}^2 - ${a}^2 = ${c * c - a * a}$`, `$x > 0$ なので $x = ${positiveRoot(c * c - a * a)}$`],
          params: { a, c },
        };
      },
    },
    {
      id: 'special',
      title: '特別な直角三角形',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const k = range(rng, 2, 12);
        const kind = range(rng, 0, 2);
        const prompt = [
          `1辺が $${k}$ の正方形の対角線を求めよ。`,
          `1辺が $${2 * k}$ の正三角形の高さを求めよ。`,
          `$30^\\circ, 60^\\circ, 90^\\circ$ の直角三角形で斜辺が $${2 * k}$ のとき、$60^\\circ$ の角の向かいの辺を求めよ。`,
        ][kind]!;
        return {
          prompt,
          fields: [val('長さ', root(k, kind === 0 ? 2 : 3))],
          hints: [kind === 0 ? '$1 : 1 : \\sqrt{2}$' : '$1 : 2 : \\sqrt{3}$', '図をかき、比のどの数が分かっている辺にあたるかを確かめる。'],
          solution: kind === 0
            ? ['直角二等辺三角形の比 $1 : 1 : \\sqrt{2}$ より、対角線は1辺の $\\sqrt{2}$ 倍。', `$${k} \\times \\sqrt{2} = ${k}\\sqrt{2}$`]
            : [kind === 1 ? `半分に分けると、底辺 $${k}$ の $30^\\circ, 60^\\circ, 90^\\circ$ の直角三角形。` : `斜辺 $${2 * k}$ の半分 $${k}$ が、$30^\\circ$ の向かいの辺。`, `$1 : \\sqrt{3}$ より $${k} \\times \\sqrt{3} = ${k}\\sqrt{3}$`],
          params: { len: kind === 0 ? k : 2 * k, kind },
        };
      },
    },
    {
      id: 'distance',
      title: '座標の2点間の距離',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const x1 = range(rng, -6, 4);
        const y1 = range(rng, -6, 4);
        const x2 = x1 + range(rng, 1, 8);
        let y2 = y1 + range(rng, -7, 7);
        if (y2 === y1) y2 += 1;
        return {
          prompt: `2点 $A(${x1},\\ ${y1})$、$B(${x2},\\ ${y2})$ の間の距離を求めよ。`,
          fields: [val('AB', root(1, (x2 - x1) ** 2 + (y2 - y1) ** 2))],
          hints: ['横の差と縦の差を2辺とする直角三角形を考える。', '$AB^2 =$（$x$ の差）$^2 +$（$y$ の差）$^2$。'],
          solution: [
            `$AB^2 = ${x2 - x1}^2 + ${Math.abs(y2 - y1)}^2 = ${(x2 - x1) ** 2 + (y2 - y1) ** 2}$`,
            `$AB > 0$ より $AB = ${tex(root(1, (x2 - x1) ** 2 + (y2 - y1) ** 2))}$`,
          ],
          params: { x1, y1, x2, y2 },
        };
      },
    },
    {
      id: 'triangle-area',
      title: '3辺がわかる三角形の面積',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const [c, a, b] = pick([[13, 14, 15], [10, 21, 17], [13, 21, 20], [15, 14, 13], [17, 28, 25], [20, 21, 13], [5, 6, 5], [10, 12, 10], [7, 6, 5]] as const, rng);
        const k = range(rng, 1, 3);
        const [ab, bc, ca] = [c * k, a * k, b * k];
        const bh = (ab * ab - ca * ca + bc * bc) / (2 * bc);
        const h2 = ab * ab - bh * bh;
        return {
          prompt: `$AB = ${ab}$、$BC = ${bc}$、$CA = ${ca}$ の $△ABC$ の面積を求めよ。`,
          fields: [val('面積', surd(0, bc, Math.round(h2), 2))],
          hints: ['$A$ から $BC$ に垂線を引き、$BH = x$ とおく。', '$AH^2$ を2通りで表す。'],
          solution: [
            `$${ab}^2 - x^2 = ${ca}^2 - (${bc} - x)^2$`,
            `$x = ${bh}$、$AH^2 = ${h2}$ より $AH = ${tex(root(1, Math.round(h2)))}$`,
            `よって面積は $\\frac{1}{2} \\times ${bc} \\times ${tex(root(1, Math.round(h2)))} = ${tex(surd(0, bc, Math.round(h2), 2))}$`,
          ],
          params: { ab, bc, ca },
        };
      },
    },
    {
      id: 'tangent',
      title: '接線と弦',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const r = range(rng, 2, 9);
        const d = r + range(rng, 1, 9);
        return {
          prompt: `半径 $${r}$ の円 $O$ の外の点 $P$ から接線 $PA$ を引く。$OP = ${d}$ のとき、$PA$ の長さを求めよ。`,
          fields: [val('PA', root(1, d * d - r * r))],
          hints: ['接線は接点を通る半径と垂直。', '$△OAP$ は $∠A$ が直角で、$OP$ が斜辺。'],
          solution: [
            `$∠OAP = 90^\\circ$`,
            `$PA^2 = ${d}^2 - ${r}^2 = ${d * d - r * r}$`,
            `よって $PA = ${positiveRoot(d * d - r * r)}$`,
          ],
          params: { r, d },
        };
      },
    },
    {
      id: 'fold',
      title: '長方形を折り返す',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        // 頂点 D が辺 BC 上に来るように折る。直角三角形 ABF が整数比になる組を使う
        const [a, p, h] = pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]] as const, rng);
        const k = range(rng, 1, 3);
        const ab = a * k;
        const ad = h * k;
        const bf = p * k;
        const fc = ad - bf;
        // EC = x, DE = EF = ab - x
        const num = ab * ab - fc * fc;
        const den = 2 * ab;
        return {
          prompt: `$AB = ${ab}$、$AD = ${ad}$ の長方形 $ABCD$ がある。辺 $CD$ 上の点 $E$ と $A$ を結ぶ線で折ると、頂点 $D$ が辺 $BC$ 上の点 $F$ に重なった。$BF$ と $CE$ の長さを求めよ。`,
          figure: geom({
            points: { A: [0, ab], B: [0, 0], C: [ad, 0], D: [ad, ab], F: [bf, 0], E: [ad, num / den] },
            segments: ['AB', 'BC', 'CD', 'DA', 'AF', 'FE'],
            dashed: ['AE'],
            alt: '長方形を折り返して頂点Dが辺BC上に重なる図',
          }),
          fields: [val('BF', bf), val('CE', surd(num, 0, 1, den))],
          hints: ['折り返しても長さは変わらない。$AF = AD$。', '$CE = x$ とすると $EF = DE = AB - x$。'],
          solution: [
            `$BF^2 = ${ad}^2 - ${ab}^2$ より $BF = ${bf}$、$FC = ${fc}$`,
            `$x^2 + ${fc}^2 = (${ab} - x)^2$`,
            `展開すると $x^2$ が消えて $${den}x = ${num}$`,
            `よって $BF = ${bf}$、$CE = ${tex(surd(num, 0, 1, den))}$`,
          ],
          params: { ab, ad },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-equilateral',
      title: '正三角形の面積',
      level: 'practice',
      difficulty: 2,
      prompt: '1辺が $6$ の正三角形の面積を求めよ。',
      fields: [val('面積', root(9, 3))],
      hints: ['高さは $3\\sqrt{3}$。', '高さは、底辺の半分を使って三平方の定理で出せる。'],
      solution: ['高さは $1 : 2 : \\sqrt{3}$ の比より $3\\sqrt{3}$。', '面積 $= \\frac{1}{2} \\times 6 \\times 3\\sqrt{3} = 9\\sqrt{3}$'],
      params: {},
    },
    {
      id: 'b-altitude',
      title: '垂線の足',
      level: 'applied',
      difficulty: 2,
      prompt: '$AB = 7$、$BC = 6$、$CA = 5$ の $△ABC$ で、$A$ から $BC$ に垂線 $AH$ を引く。$BH$ の長さと面積を求めよ。',
      fields: [val('BH', 5), val('面積', root(6, 6))],
      hints: ['$BH = x$ とおく。', '$AH^2$ を $△ABH$ と $△ACH$ の2通りで表して等しいとおく。'],
      solution: ['$49 - x^2 = 25 - (6-x)^2$', '$x = 5$、$AH = 2\\sqrt{6}$、面積 $6\\sqrt{6}$'],
      params: {},
    },
    {
      id: 'b-incircle',
      title: '内接円と接線の長さ',
      level: 'applied',
      difficulty: 2,
      prompt: '$AB = 7$、$BC = 9$、$CA = 8$ の $△ABC$ に内接円があり、辺 $BC$、$CA$、$AB$ との接点を $D$、$E$、$F$ とする。$AF$ の長さを求めよ。',
      fields: [val('AF', 3)],
      hints: ['円の外の1点から引いた2本の接線の長さは等しい。', '$AF = x$ とおき、$BD$ と $CD$ を $x$ で表して和を $BC$ にする。'],
      solution: ['$AF = x$ とおくと $BD = 7 - x$、$CD = 8 - x$', '$(7-x) + (8-x) = 9$ より $x = 3$'],
      params: {},
    },
    {
      id: 'b-two-radii',
      title: '内接円と外接円の半径',
      level: 'applied',
      difficulty: 3,
      prompt: '$AB = 13$、$BC = 14$、$CA = 15$ の $△ABC$ の内接円の半径 $r$ と、外接円の半径 $R$ を求めよ。',
      fields: [val('r =', 4), val('R =', frac(65, 8))],
      hints: ['まず $A$ から $BC$ に下ろした垂線 $AH$ と面積。内接円は面積を3つの三角形に分ける。', '外接円は直径 $AK$ を引くと $△ABK$ ∽ $△AHC$。'],
      solution: [
        '$BH = x$ とすると $169 - x^2 = 225 - (14-x)^2$ より $x = 5$、$AH = 12$、面積 $84$',
        '$\\frac{1}{2} r (13 + 14 + 15) = 84$ より $r = 4$',
        '直径 $AK = 2R$ をとると $△ABK$ ∽ $△AHC$ で、$AB : AH = AK : AC$、$13 : 12 = 2R : 15$',
        'よって $r = 4$、$R = \\frac{65}{8}$',
      ],
      params: {},
    },
  ],
};

export default unit;
