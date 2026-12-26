/** 出題内容の不備（非実数・選択肢の固定・図の食い違い・解説の結び・表記）を多数のシードで守る */
import { describe, expect, it } from 'vitest';
import { DRILL_MODULES, getModuleById } from '../../engine/modules';
import { makeRng } from '../rng';
import { fromBank, fromGenerator, getUnit, problemFromSource, UNITS } from '../registry';
import { tex, texSet } from '../surd';
import type { Field, TbProblem } from '../types';

const SEEDS = 300;

const sources = UNITS.flatMap((u) => [...u.generators, ...u.bank].map((x) => `${u.id}/${x.id}`));
const many = (source: string, n = SEEDS) =>
  Array.from({ length: n }, (_, i) => problemFromSource(source, `q${i}`)!);

/** 生成器・固定問題の素の出力（registry で並べ替える前） */
const raw = (source: string, n = SEEDS): TbProblem[] => {
  const [unitId, id] = source.split('/') as [string, string];
  const unit = getUnit(unitId)!;
  const gen = unit.generators.find((g) => g.id === id);
  if (gen) return Array.from({ length: n }, (_, i) => fromGenerator(unit, gen, `q${i}`));
  return [fromBank(unit, unit.bank.find((b) => b.id === id)!)];
};

const flat = (s: string) =>
  s.replace(/\$/g, '').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\^\{(\d)\}/g, '^$1').replace(/\\ /g, ' ');

/** 答えが「それだけで1つの値」として書かれているか（4 が 14 や -4 の中にあるのは数えない） */
function countToken(line: string, token: string): number {
  let count = 0;
  for (let at = line.indexOf(token); at >= 0; at = line.indexOf(token, at + 1)) {
    const before = line.slice(0, at).trimEnd();
    const after = line.slice(at + token.length);
    if (/(\d|[a-zA-Z^_{}+\-×÷*/]|\\times|\\div|\\pm)$/.test(before)) continue;
    if (/^(\d|\\sqrt|[a-zA-Z]|\^(?!\\circ|\{\\circ)|\})/.test(after)) continue;
    if (/^\s*([+\-×÷*/=]|\\times|\\div)/.test(after)) continue;
    count++;
  }
  return count;
}

const hasToken = (line: string, token: string) => countToken(line, token) > 0;

function concludes(f: Field, line: string): boolean {
  const s = flat(line);
  switch (f.type) {
    case 'value':
      return hasToken(s, tex(f.answer));
    case 'set':
      return hasToken(s, flat(texSet(f.answers))) || f.answers.every((a) => hasToken(s, tex(a)));
    case 'ratio':
      return hasToken(s.replace(/\s*:\s*/g, ':'), f.answer.join(':'));
    case 'expr':
      return s.replace(/\s/g, '').includes(flat(f.canonical).replace(/\s/g, ''));
    case 'choice':
      return s.includes(flat(f.options[f.correct]!));
  }
}

const problemTexts = (p: TbProblem) => [
  p.prompt,
  ...p.hints,
  ...p.solution,
  ...(p.proof?.model ?? []),
  ...p.fields.flatMap((f) => [f.label, ...(f.type === 'choice' ? f.options : [])]),
];

describe('問題文の条件', () => {
  it('和と積を与える問題は、実数の x, y がある', () => {
    for (const p of many('expand-factor/symmetric', 3000)) {
      const { s, pr } = p.params as { s: number; pr: number };
      expect(s * s - 4 * pr, p.prompt).toBeGreaterThanOrEqual(0);
    }
    const drill = getModuleById('expand-factor').patterns.find((x) => x.id === 'symmetric-val')!;
    for (let i = 0; i < 3000; i += 1) {
      const q = drill.generate(makeRng(i));
      const m = /x \+ y = (-?\d+).*xy = (-?\d+)/.exec(q.prompt);
      expect(m, q.prompt).not.toBeNull();
      expect(Number(m![1]) ** 2 - 4 * Number(m![2]), q.prompt).toBeGreaterThanOrEqual(0);
    }
  });

  it('円錐の1周は、展開図の中心角が180°未満（頂点を通る往復にならない）', () => {
    for (const p of many('solid/cone-path', 3000)) {
      const { r, l } = p.params as { r: number; l: number };
      expect((360 * r) / l, p.prompt).toBeLessThan(180);
    }
  });

  it('食塩水は等量ずつ混ぜる問題にならない', () => {
    for (const p of many('ratio/salt', 3000)) {
      const [a, b] = p.fields.map((f) => (f.type === 'value' ? tex(f.answer) : ''));
      expect(a, p.prompt).not.toBe(b);
    }
  });
});

describe('選択肢の並び', () => {
  const withChoice = sources.filter((s) => problemFromSource(s, '0')!.fields.some((f) => f.type === 'choice'));

  it('対象がある', () => {
    expect(withChoice.length).toBeGreaterThanOrEqual(11);
  });

  it.each(withChoice)('%s: 正解がどの位置にも来る', (source) => {
    const list = many(source, 400);
    list[0]!.fields.forEach((f, i) => {
      if (f.type !== 'choice') return;
      const seen = new Set(list.map((p) => (p.fields[i] as Extract<Field, { type: 'choice' }>).correct));
      expect([...seen].sort(), `${source} 欄${i}`).toEqual(f.options.map((_, k) => k));
    });
  });

  it('同じシードなら同じ並びで、保存して読み直しても変わらない', () => {
    for (const source of withChoice) {
      const a = problemFromSource(source, 'same')!;
      expect(problemFromSource(source, 'same')).toEqual(a);
      expect(JSON.parse(JSON.stringify(a))).toEqual(a);
    }
  });
});

describe('図と問題文', () => {
  const labels = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
  /** 図の点の位置（点名の手前にある丸） */
  const points = (svg: string) =>
    Object.fromEntries(
      [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="1.8" fill="currentColor"\/><text[^>]*>([A-Z])<\/text>/g)]
        .map((m) => [m[3]!, `${m[1]},${m[2]}`]),
    );
  const joined = (svg: string, a: string, b: string) => {
    const p = points(svg);
    const lines = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)];
    return lines.some((m) => {
      const ends = [`${m[1]},${m[2]}`, `${m[3]},${m[4]}`];
      return ends.includes(p[a]!) && ends.includes(p[b]!);
    });
  };

  it('中点連結定理の図は M, N', () => {
    const svg = problemFromSource('similarity/b-midpoint', '0')!.figure!;
    expect(labels(svg)).toEqual(expect.arrayContaining(['M', 'N']));
    expect(labels(svg)).not.toContain('D');
  });

  it('三角錐の切り取りの図には BD, DE, BE があり、対角線 AG, EG はない', () => {
    const svg = problemFromSource('solid/corner', '0')!.figure!;
    for (const [a, b] of [['B', 'D'], ['D', 'E'], ['B', 'E']] as const) expect(joined(svg, a, b), a + b).toBe(true);
    expect(joined(svg, 'A', 'G')).toBe(false);
    expect(joined(svg, 'E', 'G')).toBe(false);
  });

  it('表面の最短距離の図に、立体の内部を通る線を描かない', () => {
    const figures = [
      problemFromSource('solid/box-path', '0')!.figure!,
      getUnit('solid')!.examples[1]!.figure!,
    ];
    for (const svg of figures) expect(joined(svg, 'A', 'G')).toBe(false);
    expect(joined(problemFromSource('solid/diagonal', '0')!.figure!, 'A', 'G')).toBe(true);
  });

  it('円周角の公式の NG/OK は、図にある点だけで書く', () => {
    const l = getUnit('circle')!.lessons[0]!;
    const inFigure = new Set(labels(l.figure!));
    for (const text of [l.ng, l.ok, ...l.why]) {
      for (const m of text.match(/[A-Z]/g) ?? []) expect(inFigure, `${m}: ${text}`).toContain(m);
    }
  });

  it('砂時計型の図は、AB と DC の長短が数値と合う', () => {
    for (const p of many('similarity/sandglass')) {
      const at = points(p.figure!);
      const len = (a: string, b: string) => {
        const [x1, y1] = at[a]!.split(',').map(Number);
        const [x2, y2] = at[b]!.split(',').map(Number);
        return Math.hypot(x1! - x2!, y1! - y2!);
      };
      const { ab, cd } = p.params as { ab: number; cd: number };
      expect(Math.sign(len('A', 'B') - len('D', 'C')), p.prompt).toBe(Math.sign(ab - cd));
    }
  });
});

describe('解説', () => {
  it.each(sources)('%s: 最後の行に答えの値がある', (source) => {
    for (const p of raw(source)) {
      const last = p.solution.at(-1)!;
      for (const f of p.fields) {
        expect(concludes(f, last), `${p.prompt}\n最終行: ${last}\n欄: ${f.label} ${JSON.stringify(f)}`).toBe(true);
      }
      // 同じ値の解答欄が複数あるときは、その数だけ書く（片方だけで通さない）
      const same = new Map<string, number>();
      for (const f of p.fields) if (f.type === 'value') same.set(tex(f.answer), (same.get(tex(f.answer)) ?? 0) + 1);
      for (const [token, n] of same) {
        expect(countToken(flat(last), token), `${p.prompt}\n最終行: ${last}\n${token} が ${n} 回要る`).toBeGreaterThanOrEqual(n);
      }
    }
  });

  it('動く点の解説は、面積 = S の方程式を書く', () => {
    for (const p of raw('linear-function/moving')) {
      const { s } = p.params as { s: number };
      const lines = p.solution.filter((l) => l.includes('t') && new RegExp(`= ${s}(?!\\d)`).test(l));
      expect(lines.length, p.solution.join('\n')).toBeGreaterThanOrEqual(2);
    }
  });

  it('不自然な式の表記がない', () => {
    const bad: [string, RegExp][] = [
      ['かっこや根号の前の 1', /(?<![\d.}^_])1(\(|√|\\sqrt)/],
      ['正の数のかっこ', /(×|\\times)\s*\(\d+\)/],
      ['1倍', /(?<![\d.])1倍/],
      ['同じ倍率の繰り返し', /(?<!\d)(\d+)倍と\1倍/],
      ['A より A', /(?<![\d.a-z\-])x = (-?\d+)\$? より \$?x = \1(?!\d)/],
      ['分母が 1', /\\frac\{-?\d+\}\{1\}/],
    ];
    const found = new Map<string, string>();
    for (const source of sources) {
      for (const p of raw(source)) {
        for (const t of problemTexts(p)) {
          for (const [name, re] of bad) if (re.test(t)) found.set(`${source} ${name}`, t);
        }
      }
    }
    expect(Object.fromEntries(found)).toEqual({});
  });
});

describe('難易度の表記', () => {
  const level = (source: string) => problemFromSource(source, '0')!.difficulty;

  it('中学の標準的な問題は★2まで', () => {
    for (const s of ['ratio/salt', 'linear-function/moving', 'similarity/relay', 'quadratic-function/equal-area']) {
      expect(level(s), s).toBe(2);
    }
  });

  it('数I の教科書例題は★2以上', () => {
    for (const s of ['math1-quadratic/vertex', 'math1-quadratic/min-max', 'math1-expressions/inequality']) {
      expect(level(s), s).toBeGreaterThanOrEqual(2);
    }
  });

  it('全単元に★3の演習が残る', () => {
    for (const u of UNITS) {
      expect([...u.generators, ...u.bank].some((x) => x.level === 'applied' && x.difficulty === 3), u.id).toBe(true);
    }
  });
});

describe('証明の自己採点', () => {
  it.each(['b-even-product', 'b-odd-squares'])('%s の観点は、その問題の式に触れる', (id) => {
    const p = problemFromSource(`algebra-proof/${id}`, '0')!;
    const items = p.proof!.checklist.join('\n');
    expect(items).not.toMatch(/5でくくり|余り/);
    expect(items).toContain(id === 'b-even-product' ? '2n(2n+2)' : '8');
  });
});

describe('問題文の分数', () => {
  it('数の分数は約分してから出題する', () => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const bad = sources.flatMap((source) =>
      raw(source).flatMap((p) =>
        [...p.prompt.matchAll(/\\[dt]?frac\{(\d+)\}\{(\d+)\}/g)]
          .filter((m) => gcd(Number(m[1]), Number(m[2])) > 1)
          .map((m) => `${source} ${m[0]}`),
      ),
    );
    expect([...new Set(bad)]).toEqual([]);
  });
});

describe('指摘された説明文', () => {
  const unit = (id: string) => getUnit(id)!;

  it('二重根号のヒントは、根号の中の形で和と積を示す', () => {
    for (const p of many('math1-expressions/double-root')) expect(p.hints.join()).not.toContain('根号の外の数');
  });

  it('割合のヒントは、1.2 倍を誤りのように書かない', () => {
    expect(many('ratio/b-up-down', 1)[0]!.hints.join()).not.toContain('ではなく');
  });

  it('錐の体積の理由は、立方体を分けた形以外にも及ぶ', () => {
    const lesson = unit('solid').lessons.find((l) => l.title.includes('錐の体積'))!;
    expect(lesson.why.join()).toContain('円錐');
  });

  it('円周角の理由は、中心が角の外側にある場合にも触れる', () => {
    const lesson = unit('circle').lessons.find((l) => l.title.includes('中心角'))!;
    expect(lesson.why.join()).toContain('外側');
  });

  it('ドリルの放物線と直線の解き方は、係数をかっこのまま並べない', () => {
    const pattern = DRILL_MODULES.flatMap((m) => m.patterns).find((x) => x.id === 'parabola-line-intersect')!;
    for (let i = 0; i < 500; i += 1) {
      const q = pattern.generate(makeRng(i));
      expect(q.technique).not.toMatch(/[+\-−]\s*\(\s*[-−]?\d+\s*\)/);
    }
  });
});
