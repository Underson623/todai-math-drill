import { describe, expect, it } from 'vitest';
import { createInitialProgress, recordTextbookAttempt } from '../../storage/progressStore';
import { composePrint, currentUnit, PRINT_PLAN, roleOf } from '../print';
import { problemFromSource, UNITS } from '../registry';

const base = createInitialProgress('light', new Date(2030, 0, 1));

describe('今日のプリント', () => {
  for (const variant of ['weekday', 'holiday'] as const) {
    it(`${variant}: 全単元で、問題数がそろい重複しない`, () => {
      const plan = PRINT_PLAN[variant];
      for (const unit of UNITS) {
        const state = { ...base, textbook: { ...base.textbook, currentUnitId: unit.id } };
        for (let seed = 0; seed < 20; seed += 1) {
          const print = composePrint(state, variant, '2030-01-01', `s${seed}`);
          const roles = print.items.map(roleOf);
          expect(roles.filter((r) => r === 'practice'), unit.id).toHaveLength(plan.practice);
          expect(roles.filter((r) => r === 'applied'), unit.id).toHaveLength(plan.applied);
          expect(roles.filter((r) => r === 'proof'), unit.id).toHaveLength(1);
          expect(new Set(print.items.map((i) => i.problem.key)).size).toBe(print.items.length);
          expect(new Set(print.items.map((i) => i.id)).size).toBe(print.items.length);
        }
      }
    });
  }

  it('期限が来た復習と苦手を入れる', () => {
    const problem = problemFromSource(`${UNITS[2]!.id}/${UNITS[2]!.generators[0]!.id}`, 'x')!;
    const state = recordTextbookAttempt(base, problem, false, new Date(2030, 0, 1));
    const before = composePrint(state, 'weekday', '2030-01-03', 's');
    expect(before.items.map(roleOf)).not.toContain('review');
    const after = composePrint(state, 'weekday', '2030-01-04', 's');
    const review = after.items.filter((i) => roleOf(i) === 'review');
    expect(review.map((i) => i.problem.sourceId)).toEqual([problem.sourceId]);
  });

  it('現在の単元の指定がなければ最初の未定着の単元', () => {
    expect(currentUnit(base).id).toBe(UNITS[0]!.id);
  });
});
