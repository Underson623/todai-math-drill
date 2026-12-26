import { describe, expect, it } from 'vitest';
import { DRILL_MODULES } from '../../engine/modules';
import { gradeFields } from '../answer';
import { fromBank, fromGenerator, UNITS } from '../registry';
import { plain, surdValue } from '../surd';
import type { Field, TbProblem } from '../types';
import type { Answer, Verifier } from './verify/helpers';

const SEEDS = 300;
const verifiers = import.meta.glob<{ default: Record<string, Verifier> }>(
  ['./verify/*.ts', '!./verify/helpers.ts', '!./verify/geometry.ts'],
  { eager: true },
);
const verifierFor = (unitId: string) => verifiers[`./verify/${unitId}.ts`]?.default ?? {};

function exprFn(src: string): (x: number, y: number) => number {
  const js = src
    .replace(/(\d|[xy)])(?=[xy(])/g, '$1*')
    .replace(/(\d|[xy)])(?=[xy(])/g, '$1*')
    .replace(/\^/g, '**');
  return new Function('x', 'y', `return ${js};`) as (x: number, y: number) => number;
}

function answerOf(f: Field): Answer {
  switch (f.type) {
    case 'value':
      return surdValue(f.answer);
    case 'set':
      return f.answers.map(surdValue);
    case 'ratio':
      return f.answer;
    case 'expr':
      return exprFn(f.canonical);
    case 'choice':
      return f.options[f.correct]!;
  }
}

function typed(f: Field): string {
  switch (f.type) {
    case 'value':
      return plain(f.answer);
    case 'set':
      return f.answers.map(plain).join(',');
    case 'ratio':
      return f.answer.join(':');
    case 'expr':
      return f.canonical;
    case 'choice':
      return String(f.correct);
  }
}

function checkProblem(p: TbProblem, verify: Verifier) {
  expect(p.fields.length, p.key).toBeGreaterThan(0);
  // ヒントは段階を分けて2つ以上。解説は途中の式を含めて2行以上（答えだけで終わらせない）
  expect(p.hints.length, `hints: ${p.sourceId}`).toBeGreaterThanOrEqual(2);
  expect(p.solution.length, `solution: ${p.sourceId}`).toBeGreaterThanOrEqual(2);
  const text = [p.prompt, ...p.hints, ...p.solution].join('\n');
  expect(text, p.key).not.toMatch(/NaN|undefined|Infinity|\[object/);
  verify(p, p.fields.map(answerOf));
  // 模範解答をそのまま打ち込むと正解になる
  const graded = gradeFields(p.fields, p.fields.map(typed));
  expect(graded.status, `${p.key} ${p.fields.map(typed).join(' | ')}`).toBe('correct');
}

const drillKeys = new Set(
  DRILL_MODULES.flatMap((m) => m.patterns.map((pat) => `${m.id}:${pat.id}`)),
);

describe('教科書の単元', () => {
  it('単元IDと並び順が重複しない', () => {
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(UNITS.length);
    expect(new Set(UNITS.map((u) => u.order)).size).toBe(UNITS.length);
  });

  for (const unit of UNITS) {
    describe(unit.id, () => {
      const table = verifierFor(unit.id);
      const ids = [...unit.generators.map((g) => g.id), ...unit.bank.map((b) => b.id)];

      it('必要な内容がそろい、全問に検算がある', () => {
        expect(unit.lessons.length).toBeGreaterThanOrEqual(2);
        expect(unit.lessons.some((l) => l.figure)).toBe(true);
        expect(unit.examples.length).toBeGreaterThanOrEqual(2);
        expect(unit.generators.filter((g) => g.level === 'practice').length).toBeGreaterThanOrEqual(3);
        expect(unit.generators.filter((g) => g.level === 'applied').length).toBeGreaterThanOrEqual(2);
        expect(unit.bank.length).toBeGreaterThanOrEqual(3);
        const applied = [...unit.generators, ...unit.bank].filter((x) => x.level === 'applied');
        expect(applied.some((x) => x.difficulty === 2)).toBe(true);
        expect(applied.some((x) => x.difficulty === 3)).toBe(true);
        expect(new Set(ids).size).toBe(ids.length);
        expect(Object.keys(table).sort()).toEqual([...ids].sort());
        const links = [...unit.drill, ...unit.generators.flatMap((g) => (g.drill ? [g.drill] : []))];
        for (const d of links) expect(drillKeys.has(d), d).toBe(true);
      });

      for (const gen of unit.generators) {
        it(`${gen.id}: ${SEEDS} シードで成立し、検算が一致する`, () => {
          const seen = new Set<string>();
          for (let i = 0; i < SEEDS; i += 1) {
            const p = fromGenerator(unit, gen, `t${i}`);
            seen.add(p.key);
            checkProblem(p, table[gen.id]!);
          }
          expect(seen.size).toBeGreaterThanOrEqual(5);
        }, 30000);
      }

      it('固定問題の検算', () => {
        for (const item of unit.bank) checkProblem(fromBank(unit, item), table[item.id]!);
      });
    });
  }
});
