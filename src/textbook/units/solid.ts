import type { UnitDef } from '../types';
import { frac, geom, pick, range, root, surd, tex, val } from '../lib';

/** 直方体。diagonal のときだけ、内部の対角線 AG と底面の EG を描く */
const cuboid = (a: string, b: string, c: string, diagonal = false) =>
  geom({
    points: { E: [0, 0], F: [5, 0], G: [7, 1.6], H: [2, 1.6], A: [0, 4], B: [5, 4], C: [7, 5.6], D: [2, 5.6] },
    segments: ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'AE', 'BF', 'CG'],
    dashed: diagonal ? ['EH', 'HG', 'DH', 'AG', 'EG'] : ['EH', 'HG', 'DH'],
    lengths: [['E', 'F', a], ['F', 'G', b], ['A', 'E', c]],
    width: 220,
    alt: diagonal ? '直方体ABCD-EFGHと対角線AG' : '直方体ABCD-EFGH',
  });

/** 立方体を平面 BDE で切る図。左の面にある DE は見えないので破線 */
const cubeCorner = (a: string) =>
  geom({
    points: { E: [0, 0], F: [4, 0], G: [5.8, 1.5], H: [1.8, 1.5], A: [0, 4], B: [4, 4], C: [5.8, 5.5], D: [1.8, 5.5] },
    shade: [['B', 'D', 'E']],
    segments: ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'AE', 'BF', 'CG', 'BD', 'BE'],
    dashed: ['EH', 'HG', 'DH', 'DE'],
    lengths: [['E', 'F', a]],
    width: 210,
    alt: '立方体ABCD-EFGHと、3点B,D,Eを結ぶ三角形',
  });

const cone = (r: string, l: string) =>
  geom({
    points: { O: [0, 8], H: [0, 0], A: [4, 0], B: [-4, 0] },
    ellipses: [{ c: 'H', rx: 4, ry: 1.2 }],
    segments: ['OA', 'OB'],
    dashed: ['OH', 'HA'],
    right: [['H', 'O', 'A']],
    hidden: ['B'],
    lengths: [['H', 'A', r], ['O', 'A', l]],
    width: 170,
    alt: '円錐の頂点O、底面の中心H、底面の周上の点A',
  });

/** 長さの2乗 n から長さを書く。簡単にできないときは同じ式を2回書かない */
const positiveRoot = (n: number) => {
  const simple = tex(root(1, n));
  return simple === `\\sqrt{${n}}` ? simple : `\\sqrt{${n}} = ${simple}`;
};

const unit: UnitDef = {
  id: 'solid',
  phase: 'phase0',
  order: 11,
  title: '空間図形',
  summary: '対角線、錐の体積、展開図と最短距離、相似な立体',
  drill: [
    'solid-geometry:cuboid-diagonal',
    'solid-geometry:cube-diagonal',
    'solid-geometry:cone-height-volume',
    'solid-geometry:square-pyramid',
  ],
  lessons: [
    {
      title: '立体は「断面の平面」に直して考える',
      formula: '直方体の対角線 $= \\sqrt{a^2 + b^2 + c^2}$',
      why: [
        '底面の対角線 $EG$ は $\\sqrt{a^2 + b^2}$。$AE$ は底面に垂直なので $△AEG$ は直角三角形。',
        '三平方の定理を2回使うと $AG^2 = a^2 + b^2 + c^2$。',
      ],
      figure: cuboid('a', 'b', 'c', true),
      ng: '見取図の見た目の角度で直角かどうかを判断する',
      ok: '直角を含む平面を1つ取り出して描き直す',
    },
    {
      title: '錐の体積は柱の3分の1',
      formula: '錐の体積 $= \\frac{1}{3} \\times$ 底面積 $\\times$ 高さ',
      why: [
        '立方体は、1つの頂点を共通の頂点とする合同な四角錐3個に分けられる。だからこの四角錐は、底面と高さが同じ角柱の $\\frac{1}{3}$。',
        'この四角錐と角柱を高さの方向に $k$ 倍すると、体積はどちらも $k$ 倍になる。だから高さが底面の1辺と違う四角錐でも $\\frac{1}{3}$。',
        '高さと底面積が同じ立体は、底面に平行な切り口の面積がどの高さでも等しければ体積も等しい。どんな形の底面の錐もこの関係になるので、三角錐や円錐でも $\\frac{1}{3}$ になる。',
      ],
      figure: cone('r', 'l'),
      ng: '母線を高さとして使う',
      ok: '高さは $\\sqrt{l^2 - r^2}$。$\\frac{1}{3}$ を忘れない',
    },
    {
      title: '表面の最短距離は展開図で直線',
      formula: '円錐の側面の展開図の中心角 $= 360^\\circ \\times \\frac{底面の半径}{母線}$。相似な立体の体積比は相似比の3乗',
      why: [
        '展開図のおうぎ形の弧の長さは底面の円周と等しい。$2\\pi l \\times \\frac{x}{360} = 2\\pi r$ より $x = 360 \\times \\frac{r}{l}$。',
        '側面をはがしても表面上の長さは変わらず、平面の最短は直線。',
        '立体は縦・横・高さの3方向が同じ倍率になるので体積は3乗。',
      ],
      ng: '側面を1周する最短距離を底面の円周にする',
      ok: '展開して2点を線分で結ぶ',
    },
  ],
  examples: [
    {
      title: '円錐の側面を1周',
      difficulty: 2,
      prompt: '母線 $OA = 6$、底面の半径 $2$ の円錐で、点 $A$ から側面を1周して $A$ に戻る最短の長さを求めよ。',
      figure: cone('2', '6'),
      steps: ['中心角は $360^\\circ \\times \\frac{2}{6} = 120^\\circ$', '展開図で $A$ と $A\'$ を線分で結ぶ。$△OAA\'$ は $OA = OA\' = 6$ の二等辺三角形。', '$O$ から垂線を下ろすと $30^\\circ, 60^\\circ$ の直角三角形。', '$AA\' = 2 \\times 3\\sqrt{3} = 6\\sqrt{3}$'],
    },
    {
      title: '直方体の表面',
      difficulty: 2,
      prompt: '$EF = 6$、$FG = 2$、$AE = 4$ の直方体で、$A$ から辺 $BF$ を通って $G$ まで行く最短の長さを求めよ。',
      figure: cuboid('6', '2', '4'),
      steps: ['面 $ABFE$ と面 $BCGF$ を平らに開く。', '横は $6 + 2 = 8$、縦は $4$。', '$\\sqrt{8^2 + 4^2} = 4\\sqrt{5}$'],
    },
  ],
  generators: [
    {
      id: 'diagonal',
      title: '直方体の対角線',
      level: 'practice',
      difficulty: 1,
      drill: 'solid-geometry:cuboid-diagonal',
      make: (rng) => {
        const a = range(rng, 1, 9);
        const b = range(rng, 1, 9);
        const c = range(rng, 1, 12);
        return {
          prompt: `縦 $${a}$、横 $${b}$、高さ $${c}$ の直方体の対角線の長さを求めよ。`,
          figure: cuboid(`${a}`, `${b}`, `${c}`, true),
          fields: [val('AG', root(1, a * a + b * b + c * c))],
          hints: ['3辺の2乗の和。', '底面の対角線を出してから、高さと合わせてもう一度三平方。'],
          solution: [
            `$AG^2 = ${a}^2 + ${b}^2 + ${c}^2 = ${a * a + b * b + c * c}$`,
            `よって $AG = ${positiveRoot(a * a + b * b + c * c)}$`,
          ],
          params: { a, b, c },
        };
      },
    },
    {
      id: 'cone',
      title: '円錐の高さと体積',
      level: 'practice',
      difficulty: 1,
      drill: 'solid-geometry:cone-height-volume',
      make: (rng) => {
        const [r, h, l] = pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [8, 15, 17]] as const, rng);
        return {
          prompt: `母線 $${l}$、底面の半径 $${r}$ の円錐の高さと体積を求めよ。（体積は $V\\pi$ の $V$ を入力）`,
          figure: cone(`${r}`, `${l}`),
          fields: [val('高さ', h), val('体積 V', frac(r * r * h, 3), 'π')],
          hints: ['高さは母線と半径の直角三角形から。', '体積は $\\frac{1}{3} \\times$ 底面積 $\\times$ 高さ。'],
          solution: [
            `$h^2 = ${l}^2 - ${r}^2$ より $h = ${h}$`,
            `$\\frac{1}{3} \\times ${r}^2\\pi \\times ${h} = ${tex(frac(r * r * h, 3))}\\pi$`,
            `よって高さは $${h}$、体積は $${tex(frac(r * r * h, 3))}\\pi$`,
          ],
          params: { r, l },
        };
      },
    },
    {
      id: 'pyramid',
      title: '正四角錐の体積',
      level: 'practice',
      difficulty: 2,
      drill: 'solid-geometry:square-pyramid',
      make: (rng) => {
        const a = range(rng, 1, 5) * 2;
        const l = a + range(rng, 0, 4);
        const h2 = l * l - (a * a) / 2;
        return {
          prompt: `底面が1辺 $${a}$ の正方形で、側面の辺がすべて $${l}$ の正四角錐の高さと体積を求めよ。`,
          fields: [val('高さ', root(1, h2)), val('体積', root(a * a, h2, 3))],
          hints: ['頂点から下ろした垂線の足は、正方形の対角線の中点。', '対角線の半分と側面の辺で直角三角形を作り、高さを出す。'],
          solution: [
            `対角線の半分は $${a === 2 ? '' : a / 2}\\sqrt{2}$`,
            `$h^2 = ${l}^2 - ${(a * a) / 2} = ${h2}$ より $h = ${positiveRoot(h2)}$`,
            `体積 $= \\frac{1}{3} \\times ${a * a} \\times ${tex(root(1, h2))} = ${tex(root(a * a, h2, 3))}$`,
            `よって高さは $${tex(root(1, h2))}$、体積は $${tex(root(a * a, h2, 3))}$`,
          ],
          params: { a, l },
        };
      },
    },
    {
      id: 'frustum',
      title: '円錐を平面で切る',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, 1, 3);
        const b = a + range(rng, 1, 2);
        const k = range(rng, 1, 3);
        const whole = b * b * b * k * 3;
        // 約分できるのは 2/4 だけ。全体の体積と答えは変えずに 1/2 と書く
        const g = a === 2 && b === 4 ? 2 : 1;
        const m = a / g;
        const n = b / g;
        const top = (whole * m * m * m) / (n * n * n);
        return {
          prompt: `体積 $${whole}\\pi$ の円錐を、底面に平行な平面で切る。切り口は頂点から高さの $\\frac{${m}}{${n}}$ の位置にある。小さい円錐と、残った立体の体積を求めよ。（$V\\pi$ の $V$ を入力）`,
          fields: [val('小さい円錐', top, 'π'), val('残り', whole - top, 'π')],
          hints: ['2つの円錐は相似。体積比は相似比の3乗。', '残った立体 $=$ 全体 $-$ 小さい円錐。'],
          solution: [`相似比 $${m} : ${n}$、体積比 $${m ** 3} : ${n ** 3}$`, `小さい円錐 $${top}\\pi$、残り $${whole - top}\\pi$`],
          params: { m, n, whole },
        };
      },
    },
    {
      id: 'box-path',
      title: '直方体の表面の最短距離',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, 2, 9);
        const b = range(rng, 1, 7);
        const c = range(rng, 1, 8);
        const d2 = Math.min((a + b) ** 2 + c * c, a * a + (b + c) ** 2, (a + c) ** 2 + b * b);
        return {
          prompt: `$EF = ${a}$、$FG = ${b}$、$AE = ${c}$ の直方体がある。頂点 $A$ から表面を通って頂点 $G$ まで行く最短の長さを求めよ。`,
          figure: cuboid(`${a}`, `${b}`, `${c}`),
          fields: [val('長さ', root(1, d2))],
          hints: ['開き方は3通り。すべて比べる。', '開いた長方形の対角線が道すじ。たて・横の和の組み合わせを変えて比べる。'],
          solution: [
            `$\\sqrt{(${a}+${b})^2 + ${c}^2},\\ \\sqrt{${a}^2 + (${b}+${c})^2},\\ \\sqrt{(${a}+${c})^2 + ${b}^2}$`,
            `いちばん小さいのは $\\sqrt{${d2}}$`,
            `よって最短の長さは $${positiveRoot(d2)}$`,
          ],
          params: { a, b, c },
        };
      },
    },
    {
      id: 'cone-path',
      title: '円錐の側面を回る最短距離',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const r = range(rng, 1, 6);
        // 中心角が 60°, 90°, 120° になる母線（180°は頂点を通る往復になるので使わない）
        const [angle, times] = pick([[60, 6], [90, 4], [120, 3]] as const, rng);
        const l = r * times;
        const answer = angle === 60 ? surd(l) : angle === 90 ? root(l, 2) : root(l, 3);
        const chord = {
          60: '$△OAA\'$ は正三角形なので、$AA\'$ は母線と等しい。',
          90: '$△OAA\'$ は直角二等辺三角形なので、$AA\'$ は母線の $\\sqrt{2}$ 倍。',
          120: `$O$ から $AA\'$ に垂線を下ろすと $30^\\circ, 60^\\circ$ の直角三角形が2つでき、$AA\' = 2 \\times \\frac{\\sqrt{3}}{2} \\times ${l}$`,
        }[angle];
        return {
          prompt: `母線 $OA = ${l}$、底面の半径 $${r}$ の円錐で、点 $A$ から側面を1周して $A$ に戻る最短の長さを求めよ。`,
          figure: cone(`${r}`, `${l}`),
          fields: [val('長さ', answer)],
          hints: ['側面の展開図の中心角を求める。', '中心角 $= 360^\\circ \\times \\frac{r}{l}$。展開図の上では直線が最短。'],
          solution: [
            `中心角 $= 360^\\circ \\times \\frac{${r}}{${l}} = ${angle}^\\circ$`,
            chord,
            `よって最短の長さは $${tex(answer)}$`,
          ],
          params: { r, l },
        };
      },
    },
    {
      id: 'corner',
      title: '切り取った三角錐と垂線',
      level: 'applied',
      difficulty: 2,
      make: (rng) => {
        const a = range(rng, 1, 12);
        return {
          prompt: `1辺 $${a}$ の立方体で、頂点 $A$ と隣り合う3頂点 $B, D, E$ を通る平面で三角錐 $A$-$BDE$ を切り取る。三角錐の体積と、$A$ から面 $BDE$ に下ろした垂線の長さを求めよ。`,
          figure: cubeCorner(`${a}`),
          fields: [val('体積', frac(a ** 3, 6)), val('垂線', root(a, 3, 3))],
          hints: ['体積を2通りに表す。', '$△BDE$ は正三角形。'],
          solution: [
            a === 1
              ? '体積 $= \\frac{1}{3} \\times \\frac{1}{2} = \\frac{1}{6}$'
              : `体積 $= \\frac{1}{3} \\times \\frac{1}{2} \\times ${a}^2 \\times ${a} = ${tex(frac(a ** 3, 6))}$`,
            `$△BDE$ は1辺 $${a === 1 ? '' : a}\\sqrt{2}$ の正三角形で、面積は $${tex(root(a * a, 3, 2))}$`,
            `$\\frac{1}{3} \\times △BDE \\times h = ${tex(frac(a ** 3, 6))}$ を解くと $h = ${tex(root(a, 3, 3))}$`,
            `よって体積は $${tex(frac(a ** 3, 6))}$、垂線は $${tex(root(a, 3, 3))}$`,
          ],
          params: { a },
        };
      },
    },
  ],
  bank: [
    {
      id: 'b-sphere',
      title: '球の体積と表面積',
      level: 'practice',
      difficulty: 1,
      prompt: '半径 $3$ の球の体積と表面積を求めよ。（$V\\pi$、$S\\pi$ の $V, S$ を入力）',
      fields: [val('体積 V', 36, 'π'), val('表面積 S', 36, 'π')],
      hints: ['体積 $\\frac{4}{3}\\pi r^3$、表面積 $4\\pi r^2$。', '$r = 3$ をそれぞれの公式に代入し、$\\pi$ の前の数を答える。'],
      solution: ['$\\frac{4}{3}\\pi \\times 27 = 36\\pi$', '$4\\pi \\times 9 = 36\\pi$', 'よって体積は $36\\pi$、表面積は $36\\pi$'],
      params: {},
    },
    {
      id: 'b-net',
      title: '展開図の中心角と側面積',
      level: 'applied',
      difficulty: 2,
      prompt: '母線 $9$、底面の半径 $3$ の円錐の展開図で、側面のおうぎ形の中心角と側面積（$S\\pi$ の $S$）を求めよ。',
      figure: cone('3', '9'),
      fields: [val('中心角', 120, '°'), val('側面積 S', 27, 'π')],
      hints: ['中心角 $= 360 \\times \\frac{r}{l}$。', '側面積は $\\pi \\times$ 母線 $\\times$ 底面の半径。'],
      solution: ['$360^\\circ \\times \\frac{3}{9} = 120^\\circ$', '$\\pi \\times 9 \\times 3 = 27\\pi$', 'よって中心角は $120^\\circ$、側面積は $27\\pi$'],
      params: {},
    },
    {
      id: 'b-slice',
      title: '三角錐を切った体積比',
      level: 'applied',
      difficulty: 3,
      prompt: '$AB = AD = 6$、$AE = 3$ の直方体で、三角錐 $A$-$BDE$ の辺 $AB, AD, AE$ 上に $AP = 4$、$AQ = 4$、$AR = 2$ の点 $P, Q, R$ をとる。三角錐 $A$-$PQR$ と立体 $PQR$-$BDE$ の体積比を求めよ。',
      fields: [{ type: 'ratio', label: 'A-PQR : PQR-BDE', answer: [8, 19] }],
      hints: ['3辺とも $2 : 3$ なので相似。', '相似比が $a : b$ なら体積比は $a^3 : b^3$。引き算で残りの立体を出す。'],
      solution: ['相似比 $2 : 3$ より体積比 $8 : 27$', '残りは $27 - 8 = 19$', 'よって体積比は $8 : 19$'],
      params: {},
    },
  ],
};

export default unit;
