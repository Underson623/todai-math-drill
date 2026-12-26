import type { Content, UnitDef } from '../types';
import { choice, frac, geom, pick, range, tex, val } from '../lib';
import type { Pt } from '../figures';

const on = (deg: number): Pt => [
  Math.cos((deg * Math.PI) / 180) * 10,
  Math.sin((deg * Math.PI) / 180) * 10,
];
const meet = (a: Pt, b: Pt, c: Pt, d: Pt): Pt => {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
};

/** 円周上の4点 A,B,C,D と弦 AC・BD の交点 P */
function chordFigure(a = 145, b = 215, c = 325, d = 40): string {
  const A = on(a);
  const B = on(b);
  const C = on(c);
  const D = on(d);
  return geom({
    points: { A, B, C, D, P: meet(A, C, B, D), O: [0, 0] },
    circles: [{ c: 'O', r: 10 }],
    segments: ['AC', 'BD', 'AB', 'CD', 'AD', 'BC'],
    hidden: ['O'],
    alt: '円周上の4点A,B,C,Dと弦ACとBDの交点P',
  });
}

const diameterFigure = (cDeg: number) =>
  geom({
    points: { A: on(180), B: on(0), C: on(cDeg), O: [0, 0] },
    circles: [{ c: 'O', r: 10 }],
    segments: ['AB', 'BC', 'CA'],
    alt: 'ABを直径とする円と円周上の点C',
  });

/** 中心角と円周角の図 */
const centralFigure = (arc: number) =>
  geom({
    points: { A: on(270 - arc / 2), B: on(270 + arc / 2), P: on(95), O: [0, 0] },
    circles: [{ c: 'O', r: 10 }],
    segments: ['OA', 'OB', 'PA', 'PB'],
    alt: '弧ABに対する中心角AOBと円周角APB',
  });

const chordProof = (): Pick<Content, 'fields' | 'proof'> => ({
  fields: [
    choice('ア（①で等しい角）', ['∠PBC', '∠PCB', '∠PBA'], '∠PBC'),
    choice('イ（①の根拠）', ['弧CDに対する円周角', '弦CDに対する中心角', '平行線の同位角'], '弧CDに対する円周角'),
    choice('ウ（②の根拠）', ['対頂角', '共通な角', '錯角'], '対頂角'),
    choice('エ（相似条件）', ['2組の角がそれぞれ等しい', '2角が共通', '3組の辺の比がすべて等しい'], '2組の角がそれぞれ等しい'),
  ],
  proof: {
    model: [
      '$△PAD$ と $△PBC$ において、',
      '弧 $CD$ に対する円周角は等しいので $∠PAD = ∠PBC$ …①',
      '対頂角は等しいので $∠APD = ∠BPC$ …②',
      '①、②より、2組の角がそれぞれ等しいので $△PAD$ ∽ $△PBC$',
    ],
    checklist: [
      'どの2つの三角形かを最初に書いた',
      '円周角は「弧○○に対する」と弧で書いた',
      '対応する頂点の順に記号を並べた',
      '相似条件を定型文で書いた',
    ],
  },
});

const unit: UnitDef = {
  id: 'circle',
  phase: 'phase0',
  order: 9,
  title: '円周角と相似の証明',
  summary: '円周角の定理・直径と90°・弦の交点・証明の書き方',
  drill: ['geometry-ratio:circle-angle'],
  lessons: [
    {
      title: '円周角は中心角の半分',
      formula: '同じ弧に対する円周角 $= \\frac{1}{2} \\times$ 中心角。同じ弧なら円周角はどれも等しい',
      why: [
        '$O$ と $P$ を結んで延長すると、$△OPA$ と $△OPB$ はどちらも半径を2辺にもつ二等辺三角形。',
        '二等辺三角形の外角は底角の2倍。2つ分を合わせると中心角が円周角の2倍になる。',
        '$O$ が $∠APB$ の外側にあるときは、同じ2倍の関係を2つの角の差にとる。',
      ],
      figure: centralFigure(110),
      ng: '中心 $O$ でない点を頂点にする角を中心角とみなして、半分にする',
      ok: '中心角は頂点が中心 $O$ の $∠AOB$ だけ。$∠APB = \\frac{1}{2}∠AOB$',
    },
    {
      title: '直径の上の円周角は90°',
      formula: '$AB$ が直径なら $∠ACB = 90^\\circ$',
      why: ['直径に対する中心角は $180^\\circ$。円周角はその半分。'],
      figure: diameterFigure(65),
      ng: '直径を見ても直角を書き込まない',
      ok: '直径があればすぐ直角記号を書く。三平方の定理が使える',
    },
    {
      title: '相似の証明は4行',
      formula: '三角形の宣言 → 等しい角①と根拠 → 等しい角②と根拠 → 相似条件',
      why: [
        '2組の角が決まれば残りの角も決まるので、形が同じになる。',
        '円の問題では「同じ弧に対する円周角」「対頂角」「共通な角」のどれかで角が見つかる。',
      ],
      figure: chordFigure(),
      ng: '「弦 $CD$ に対する円周角」「2つの角が共通」',
      ok: '「弧 $CD$ に対する円周角」「2組の角がそれぞれ等しい」',
    },
  ],
  examples: [
    {
      title: '弦の交点の相似',
      difficulty: 2,
      prompt: '図で $PA = 6$、$PB = 3$、$PD = 4$ のとき、$PC$ を求めよ。',
      figure: chordFigure(),
      steps: [
        '弧 $CD$ に対する円周角より $∠PAD = ∠PBC$、対頂角より $∠APD = ∠BPC$。',
        '$△PAD$ ∽ $△PBC$',
        '対応する辺の比: $PA : PB = PD : PC$ → $6 : 3 = 4 : PC$',
        '$PC = 2$。検算: $PA \\times PC = 12$、$PB \\times PD = 12$。',
      ],
    },
    {
      title: '直径と角度',
      difficulty: 1,
      prompt: '$AB$ が直径で $∠ABC = 35^\\circ$ のとき、$∠BAC$ を求めよ。',
      figure: diameterFigure(70),
      steps: ['直径なので $∠ACB = 90^\\circ$。', '$∠BAC = 180^\\circ - 90^\\circ - 35^\\circ = 55^\\circ$'],
    },
  ],
  generators: [
    {
      id: 'central',
      title: '中心角と円周角',
      level: 'practice',
      difficulty: 1,
      make: (rng) => {
        const half = range(rng, 25, 80);
        const arc = half * 2;
        const forward = rng() < 0.5;
        return {
          prompt: forward
            ? `弧 $AB$ に対する中心角が $∠AOB = ${arc}^\\circ$ のとき、同じ弧に対する円周角 $∠APB$ は何度か。`
            : `弧 $AB$ に対する円周角が $∠APB = ${half}^\\circ$ のとき、中心角 $∠AOB$ は何度か。`,
          figure: centralFigure(arc),
          fields: [val(forward ? '∠APB' : '∠AOB', forward ? half : arc, '°')],
          hints: ['円周角は中心角の半分。', 'どちらの角が中心にあるかを図で確かめる。中心角の方が大きい。'],
          solution: [forward ? '円周角は中心角の半分。' : '中心角は円周角の2倍。', forward ? `$${arc}^\\circ \\times \\frac{1}{2} = ${half}^\\circ$` : `$${half}^\\circ \\times 2 = ${arc}^\\circ$`],
          params: { shown: forward ? arc : half, forward: forward ? 1 : 0 },
        };
      },
    },
    {
      id: 'diameter',
      title: '直径と円周角',
      level: 'practice',
      difficulty: 1,
      drill: 'geometry-ratio:circle-angle',
      make: (rng) => {
        const t = range(rng, 18, 72);
        return {
          prompt: `$AB$ を直径とする円の周上に点 $C$ がある。$∠ABC = ${t}^\\circ$ のとき、$∠BAC$ は何度か。`,
          figure: diameterFigure(180 - 2 * t),
          fields: [val('∠BAC', 90 - t, '°')],
          hints: ['直径に対する円周角は $90^\\circ$。', '三角形の内角の和 $180^\\circ$ から、残りの角を引き算で出す。'],
          solution: [`$∠ACB = 90^\\circ$`, `$∠BAC = 90^\\circ - ${t}^\\circ = ${90 - t}^\\circ$`],
          params: { b: t },
        };
      },
    },
    {
      id: 'chord-angle',
      title: '弦の交点の角',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const x = range(rng, 20, 55);
        const y = range(rng, 20, 55);
        return {
          prompt: `円周上に4点 $A, B, C, D$ がこの順にあり、弦 $AC$ と $BD$ の交点を $P$ とする。$∠ABD = ${x}^\\circ$、$∠BDC = ${y}^\\circ$ のとき、$∠BPC$ は何度か。`,
          figure: chordFigure(),
          fields: [val('∠BPC', x + y, '°')],
          hints: ['弧 $BC$ に対する円周角から $∠BAC$ が分かる。', '$∠BPC$ は $△ABP$ の外角。'],
          solution: [`$∠BAC = ∠BDC = ${y}^\\circ$`, `$∠BPC = ∠BAP + ∠ABP = ${y}^\\circ + ${x}^\\circ = ${x + y}^\\circ$`],
          params: { abd: x, bdc: y },
        };
      },
    },
    {
      id: 'chord-length',
      title: '弦の交点と長さ',
      level: 'practice',
      difficulty: 2,
      make: (rng) => {
        const k = range(rng, 1, 4);
        const u = range(rng, 2, 5);
        let w = range(rng, 2, 6);
        if (w === u) w += 1;
        // PA·PC = PB·PD
        const pa = u * k;
        const pc = w;
        const pb = w * k;
        const pd = u;
        return {
          prompt: `弦 $AC$ と $BD$ が点 $P$ で交わる。$PA = ${pa}$、$PB = ${pb}$、$PD = ${pd}$ のとき、$PC$ を求めよ。`,
          figure: chordFigure(),
          fields: [val('PC', pc)],
          hints: ['$△PAD$ ∽ $△PBC$ を使う。', '対応は $PA$ と $PB$、$PD$ と $PC$。'],
          solution: [`$PA : PB = PD : PC$`, `$${pa} : ${pb} = ${pd} : PC$ より $PC = ${pc}$`],
          params: { pa, pb, pd },
        };
      },
    },
    {
      id: 'proof-chords',
      title: '弦の交点の相似を証明する',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, 120, 165);
        const b = range(rng, 200, 235);
        const c = range(rng, 300, 345);
        const d = range(rng, 20, 65);
        return {
          prompt: '図で、4点 $A, B, C, D$ は円周上にあり、$P$ は弦 $AC$ と $BD$ の交点である。$△PAD$ ∽ $△PBC$ を証明する。空欄を選んでから、自分の言葉で全文を書いてみよう。\n$∠PAD = $ ア …①（理由: イ）\n$∠APD = ∠BPC$ …②（理由: ウ）\n①、②より、エ ので相似。',
          figure: chordFigure(a, b, c, d),
          ...chordProof(),
          hints: ['$∠PAD$ は弧 $CD$ を見込んでいる。', '弧 $CD$ を見込むもう1つの角は、頂点が $B$。'],
          solution: [
            '① $∠PAD = ∠PBC$（弧 $CD$ に対する円周角）',
            '② $∠APD = ∠BPC$（対頂角）',
            '①、②より、2組の角がそれぞれ等しいので $△PAD$ ∽ $△PBC$。',
            'よって ア は「∠PBC」、イ は「弧CDに対する円周角」、ウ は「対頂角」、エ は「2組の角がそれぞれ等しい」',
          ],
          params: { a, b, c, d },
        };
      },
    },
    {
      id: 'diameter-chords',
      title: '直径・相似・三平方の融合',
      level: 'applied',
      difficulty: 3,
      make: (rng) => {
        const [x, y, z] = pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10]] as const, rng);
        const m = range(rng, 2, 4);
        // CP = x, AC = y, PA = z, PD = m x
        const pd = m * x;
        return {
          prompt: `$AB$ を直径とする円の周上に2点 $C, D$ があり、弦 $AD$ と $BC$ は点 $P$ で交わる。$AC = ${y}$、$CP = ${x}$、$PD = ${pd}$ のとき、$PB$ と $△PBD$ の面積を求めよ。`,
          fields: [val('PB', m * z), val('△PBD', frac(m * m * x * y, 2))],
          hints: ['直径なので $∠ACB = ∠ADB = 90^\\circ$。まず $PA$。', '$△PAC$ ∽ $△PBD$。面積比は相似比の2乗。'],
          solution: [
            `$PA = \\sqrt{${y}^2 + ${x}^2} = ${z}$`,
            `$△PAC$ ∽ $△PBD$ で相似比は $CP : DP = 1 : ${m}$`,
            `$PB = ${z} \\times ${m} = ${m * z}$`,
            `$△PBD$ は $△PAC$ の $${m * m}$ 倍なので $\\frac{1}{2} \\times ${x} \\times ${y} \\times ${m * m} = ${tex(frac(m * m * x * y, 2))}$`,
            `よって $PB = ${m * z}$、$△PBD = ${tex(frac(m * m * x * y, 2))}$`,
          ],
          params: { ac: y, cp: x, pd },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-central',
      title: '中心角124°',
      level: 'practice',
      difficulty: 1,
      prompt: '弧 $AB$ に対する中心角が $124^\\circ$ のとき、同じ弧に対する円周角は何度か。',
      figure: centralFigure(124),
      fields: [val('円周角', 62, '°')],
      hints: ['半分にする。', '円周角の定理：同じ弧なら、円周角は中心角の $\\frac{1}{2}$ 倍。'],
      solution: ['円周角は、同じ弧に対する中心角の半分。', '$124^\\circ \\times \\frac{1}{2} = 62^\\circ$'],
      params: {},
    },
    {
      id: 'b-bisector-proof',
      title: '角の二等分線の相似を証明する',
      level: 'applied',
      difficulty: 2,
      prompt: '$△ABC$ が円に内接し、$∠BAC$ の二等分線が辺 $BC$ と点 $E$、円と点 $D$（$A$ 以外）で交わる。$△ABD$ ∽ $△AEC$ を証明する。\n$∠BAD = $ ア …①（理由: イ）\n$∠ADB = $ ウ …②（理由: 弧 $AB$ に対する円周角）',
      fields: [
        choice('ア', ['∠EAC', '∠ACE', '∠ABE'], '∠EAC'),
        choice('イ', ['ADは∠BACの二等分線', '対頂角', '弧BDに対する円周角'], 'ADは∠BACの二等分線'),
        choice('ウ', ['∠ACE', '∠AEC', '∠EAC'], '∠ACE'),
      ],
      proof: {
        model: [
          '$△ABD$ と $△AEC$ において、',
          '$AD$ は $∠BAC$ の二等分線なので $∠BAD = ∠EAC$ …①',
          '弧 $AB$ に対する円周角は等しいので $∠ADB = ∠ACE$ …②',
          '①、②より、2組の角がそれぞれ等しいので $△ABD$ ∽ $△AEC$',
        ],
        checklist: ['二等分線から角の等しさを書いた', '円周角の弧を正しく書いた', '頂点の対応順が合っている', '相似条件を定型文で書いた'],
      },
      hints: ['$∠ADB$ と同じ弧 $AB$ を見込む角は、頂点が $C$。', '$AD$ は $∠BAC$ の二等分線なので、等しい角の組がまず1つできる。'],
      solution: [
        '① $∠BAD = ∠EAC$（$AD$ は $∠BAC$ の二等分線）',
        '② $∠ADB = ∠ACE$（弧 $AB$ に対する円周角）',
        '①、②より、2組の角がそれぞれ等しいので $△ABD$ ∽ $△AEC$。',
        'よって ア は「∠EAC」、イ は「ADは∠BACの二等分線」、ウ は「∠ACE」',
      ],
      params: {},
    },
    {
      id: 'b-bisector-length',
      title: '二等分線と長さ',
      level: 'applied',
      difficulty: 2,
      prompt: '$△ABC$ が円に内接し、$∠BAC$ の二等分線が辺 $BC$ と点 $E$、円と点 $D$ で交わる。$AB = 6$、$AC = 4$、$AE = 3$ のとき、$AD$ と、面積比 $△ABD : △AEC$ を求めよ。',
      fields: [val('AD', 8), { type: 'ratio', label: '△ABD : △AEC', answer: [4, 1] }],
      hints: ['$△ABD$ ∽ $△AEC$。', '対応は $AB$ と $AE$、$AD$ と $AC$。'],
      solution: ['$AB : AE = AD : AC$ → $6 : 3 = AD : 4$ より $AD = 8$', '相似比 $2 : 1$ なので面積比は $4 : 1$', 'よって $AD = 8$、$△ABD : △AEC = 4 : 1$'],
      params: {},
    },
    {
      id: 'b-tangent-like',
      title: '弦の長さと三平方',
      level: 'applied',
      difficulty: 2,
      prompt: '半径 $5$ の円で、中心からの距離が $3$ の弦 $AB$ がある。$AC$ が直径となる点 $C$ をとるとき、$AB$ と $BC$ の長さを求めよ。',
      fields: [val('AB', 8), val('BC', 6)],
      hints: ['中心から弦に下ろした垂線は弦を2等分する。', '$AC$ が直径なので $∠ABC = 90^\\circ$。'],
      solution: ['$AB = 2\\sqrt{5^2 - 3^2} = 8$', '$BC = \\sqrt{10^2 - 8^2} = 6$（中点連結定理で $3$ の2倍でもある）', 'よって $AB = 8$、$BC = 6$'],
      params: {},
    },
  ],
};

export default unit;
