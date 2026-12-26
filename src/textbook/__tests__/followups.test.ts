/** 公開後に直す説明と表記 */
import { describe, expect, it } from 'vitest';
import { DRILL_MODULES } from '../../engine/modules';
import { makeRng } from '../rng';
import { fromBank, fromGenerator, getUnit, UNITS } from '../registry';
import type { TbProblem } from '../types';

const generated: [string, TbProblem][] = UNITS.flatMap((u) => [
  ...u.generators.flatMap((g) =>
    Array.from({ length: 2000 }, (_, i) => [`${u.id}/${g.id}`, fromGenerator(u, g, `n${i}`)] as [string, TbProblem]),
  ),
  ...u.bank.map((b) => [`${u.id}/${b.id}`, fromBank(u, b)] as [string, TbProblem]),
]);

const lines = (p: TbProblem) => [
  p.prompt,
  ...p.hints,
  ...p.solution,
  ...(p.proof?.model ?? []),
  ...p.fields.flatMap((f) => (f.type === 'choice' ? f.options : [])),
];

/** 該当する行を生成器ごとに1つ返す */
const offenders = (pattern: RegExp) => {
  const found = new Map<string, string>();
  for (const [source, p] of generated) {
    const line = lines(p).find((l) => pattern.test(l));
    if (line) found.set(source, line);
  }
  return Object.fromEntries(found);
};

describe('説明の正しさ', () => {
  it('錐の体積の理由は、高さが一般の場合につながる', () => {
    const lesson = getUnit('solid')!.lessons.find((l) => l.title.includes('錐の体積'))!;
    expect(lesson.why.join()).toMatch(/高さの方向に.*倍/);
  });

  it('整数の解をもつ確率の解説は、p, q が解であることを書いてから組を並べる', () => {
    const unit = getUnit('probability')!;
    const { solution } = fromBank(unit, unit.bank.find((b) => b.id === 'b-roots')!);
    const pairs = solution.findIndex((l) => l.includes('(1,1)'));
    const defined = solution.findIndex((l) => l.includes('解を $p, q$'));
    expect(defined).toBeGreaterThanOrEqual(0);
    expect(defined).toBeLessThanOrEqual(pairs);
  });
});

describe('式の表記', () => {
  it('文字の係数 1 を書かない', () => {
    expect(offenders(/(?<![\d.}])1n(?![a-z])/)).toEqual({});
  });

  it('1 をかける式を書かない', () => {
    expect(offenders(/\\times 1(?![\d./^])|(?<![\d./^_{])1 \\times|(?<![\d.])[×] ?1(?![\d./])/)).toEqual({});
  });

  it('右辺が 0 のとき「7x = 0 より x = 0」と書かない', () => {
    expect(offenders(/\d+[a-z] = 0\$?\s*より/)).toEqual({});
  });

  it('ドリルの解き方に「+ -」を出さない', () => {
    const found = new Map<string, string>();
    for (const m of DRILL_MODULES) {
      for (const pattern of m.patterns) {
        for (let i = 0; i < 2000; i += 1) {
          const q = pattern.generate(makeRng(i));
          if (/\+\s*[-−]/.test(q.technique)) found.set(`${m.id}:${pattern.id}`, q.technique);
        }
      }
    }
    expect(Object.fromEntries(found)).toEqual({});
  });
});

describe('1 を省いた後の式', () => {
  const statics = UNITS.flatMap((u) => [
    ...u.examples.flatMap((e) => e.steps),
    ...u.lessons.flatMap((l) => [l.formula, ...l.why, l.ng, l.ok]),
  ]);
  const all = [...generated.flatMap(([source, p]) => lines(p).map((l) => [source, l] as const)), ...statics.map((l) => ['static', l] as const)];

  it('同じ値が「=」で続かない', () => {
    const bad = all.filter(([, line]) => {
      const sides = line.split(/\$|、|。/).flatMap((part) => {
        const s = part.split('=').map((x) => x.trim());
        return s.slice(1).filter((x, i) => x !== '' && x === s[i]);
      });
      return sides.length > 0;
    });
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it('例題と公式にも 1 をかける式がない', () => {
    expect(statics.filter((l) => /\\times 1(?![\d./^])|(?<![\d./^_{])1 \\times/.test(l))).toEqual([]);
  });
});
