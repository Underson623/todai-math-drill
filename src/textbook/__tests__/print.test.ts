import { describe, expect, it } from 'vitest';
import { createInitialProgress, recordPrintResults, recordTextbookAttempt } from '../../storage/progressStore';
import { applyReview } from '../state';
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

describe('紙の結果と復習予定', () => {
  const on = (day: number) => new Date(2030, 0, day);
  const entryOf = (state: typeof base, key: string) => state.textbook.reviews.find((r) => r.key === key)!;
  // ドリルで間違えた予定を作り、代わりの生成器の問題を紙で解く
  const drill = UNITS.flatMap((u) => u.drill)[0]!;
  const key = `drill:${drill}`;
  const seeded = {
    ...base,
    textbook: {
      ...base.textbook,
      reviews: applyReview(
        [],
        { key, sourceId: drill, unitId: null, label: 'ドリル' },
        false,
        '2030-01-01',
        '2030-01-01T00:00:00.000Z',
      ),
    },
  };
  const print = composePrint(seeded, 'weekday', '2030-01-04', 's');
  const item = print.items.find((i) => roleOf(i) === 'review')!;
  const withPrint = { ...seeded, textbook: { ...seeded.textbook, prints: [print] } };

  it('復習の問題は予定のキーを持つ', () => {
    expect(item.reviewKey).toBe(key);
  });

  it('○ で次の段階へ1回だけ進む', () => {
    const next = recordPrintResults(withPrint, print.id, { [item.id]: true }, on(4));
    expect(entryOf(next, key)).toMatchObject({ stage: 1, due: '2030-01-15' });
    expect(entryOf(next, key).done).toBeUndefined();
  });

  it('× で3日後から数え直し、別の予定は増やさない', () => {
    const next = recordPrintResults(withPrint, print.id, { [item.id]: false }, on(5));
    expect(entryOf(next, key)).toMatchObject({ stage: 0, due: '2030-01-08' });
    expect(next.textbook.reviews).toHaveLength(1);
  });
});
