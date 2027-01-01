import { describe, expect, it } from 'vitest';
import {
  buildProgressSummaryText,
  createInitialProgress,
  markPrintPrinted,
  recordPrintResults,
  recordTextbookAttempt,
} from '../../storage/progressStore';
import { applyReview, MAX_PRINTS } from '../state';
import {
  composePrint,
  currentUnit,
  defaultVariantForDate,
  diffDays,
  formatDateWithWeekday,
  isAdvancePrint,
  PRINT_PLAN,
  roleOf,
  shortDateWithWeekday,
} from '../print';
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

describe('翌日先取りプリント', () => {
  it('対象日の曜日に合わせて平日版・休日版と表記を決める', () => {
    expect(defaultVariantForDate('2026-12-29')).toBe('weekday');
    expect(formatDateWithWeekday('2026-12-29')).toBe('2026-12-29（火）');
    expect(shortDateWithWeekday('2026-12-30')).toBe('12/30（水）');
    expect(defaultVariantForDate('2027-01-01')).toBe('weekday');
    expect(defaultVariantForDate('2027-01-02')).toBe('holiday');
    expect(formatDateWithWeekday('2027-01-02')).toBe('2027-01-02（土）');
    expect(defaultVariantForDate('2027-01-03')).toBe('holiday');
    expect(defaultVariantForDate('2027-01-04')).toBe('weekday');
    expect(diffDays('2026-12-29', '2026-12-30')).toBe(1);
    expect(diffDays('2026-12-29', '2027-01-02')).toBe(4);
  });

  it('先取り判定は作成日を優先し、旧データでは今日と比較する', () => {
    expect(isAdvancePrint({ date: '2026-12-30', createdOn: '2026-12-29' }, '2026-12-29')).toBe(true);
    expect(isAdvancePrint({ date: '2026-12-30', createdOn: '2026-12-29' }, '2026-12-30')).toBe(true);
    expect(isAdvancePrint({ date: '2026-12-29', createdOn: '2026-12-29' }, '2026-12-29')).toBe(false);
    expect(isAdvancePrint({ date: '2026-12-30' }, '2026-12-29')).toBe(true);
    expect(isAdvancePrint({ date: '2026-12-29' }, '2026-12-29')).toBe(false);
  });

  it('全単元で今日分と翌日分が別のID・別セットになり、規定問数を満たす', () => {
    for (const unit of UNITS) {
      const unitState = { ...base, textbook: { ...base.textbook, currentUnitId: unit.id } };
      const todayPrint = composePrint(unitState, 'weekday', '2027-01-01', 'same', { createdOn: '2027-01-01' });
      const withToday = { ...unitState, textbook: { ...unitState.textbook, prints: [todayPrint] } };
      const tomorrowVariant = defaultVariantForDate('2027-01-02');
      expect(tomorrowVariant).toBe('holiday');
      const tomorrowPrint = composePrint(withToday, tomorrowVariant, '2027-01-02', 'same', {
        createdOn: '2027-01-01',
      });

      expect(tomorrowPrint.id).not.toBe(todayPrint.id);
      expect(tomorrowPrint.date).toBe('2027-01-02');
      expect(tomorrowPrint.createdOn).toBe('2027-01-01');
      expect(tomorrowPrint.variant).toBe('holiday');

      const roles = tomorrowPrint.items.map(roleOf);
      expect(roles.filter((r) => r === 'practice'), unit.id).toHaveLength(PRINT_PLAN.holiday.practice);
      expect(roles.filter((r) => r === 'applied'), unit.id).toHaveLength(PRINT_PLAN.holiday.applied);
      expect(roles.filter((r) => r === 'proof'), unit.id).toHaveLength(1);
      expect(new Set(tomorrowPrint.items.map((i) => i.problem.key)).size, unit.id).toBe(tomorrowPrint.items.length);

      // 今日分の問題セットと丸かぶりしない
      const todayKeys = new Set(todayPrint.items.map((i) => i.problem.key));
      const overlap = tomorrowPrint.items.filter((i) => todayKeys.has(i.problem.key)).length;
      expect(overlap, unit.id).toBeLessThan(todayPrint.items.length);
    }
  });

  it('今日分の印刷済み状態や採点結果を上書きせず、翌日分を独立して採点できる', () => {
    const day1 = new Date(2030, 0, 1, 9);
    const day1Later = new Date(2030, 0, 1, 10);
    let state = createInitialProgress('light', day1);
    const todayPrint = composePrint(state, 'weekday', '2030-01-01', 't1', { createdOn: '2030-01-01' });
    state = { ...state, textbook: { ...state.textbook, prints: [todayPrint] } };
    state = markPrintPrinted(state, todayPrint.id, day1);
    state = recordPrintResults(state, todayPrint.id, { [todayPrint.items[0]!.id]: true }, day1);

    const tomorrowPrint = composePrint(state, 'weekday', '2030-01-02', 't2', { createdOn: '2030-01-01' });
    state = {
      ...state,
      textbook: { ...state.textbook, prints: [tomorrowPrint, ...state.textbook.prints].slice(0, MAX_PRINTS) },
    };
    state = recordPrintResults(state, tomorrowPrint.id, { [tomorrowPrint.items[0]!.id]: false }, day1Later);

    const savedToday = state.textbook.prints.find((p) => p.id === todayPrint.id)!;
    const savedTomorrow = state.textbook.prints.find((p) => p.id === tomorrowPrint.id)!;
    expect(savedToday.printedAt).toBe(day1.toISOString());
    expect(savedToday.items[0]!.result).toBe(true);
    expect(savedTomorrow.printedAt).toBeUndefined();
    expect(savedTomorrow.items[0]!.result).toBe(false);
    expect(state.totalAnswered).toBe(2);
    expect(state.totalCorrect).toBe(1);
    expect(state.lastStudyDate).toBe('2030-01-01');
  });

  it('翌日期限の復習を先取りプリントで当日中に○採点しても復習段階が進む', () => {
    const problem = problemFromSource(`${UNITS[2]!.id}/${UNITS[2]!.generators[0]!.id}`, 'adv')!;
    let state = createInitialProgress('light', new Date(2030, 0, 1));
    // 1/1 に誤答 -> 期限は 1/4
    state = recordTextbookAttempt(state, problem, false, new Date(2030, 0, 1));
    expect(state.textbook.reviews[0]!.due).toBe('2030-01-04');

    // 1/3 に翌日（1/4）分を先取り作成
    const advancePrint = composePrint(state, 'weekday', '2030-01-04', 'adv1', { createdOn: '2030-01-03' });
    const reviewItem = advancePrint.items.find((i) => roleOf(i) === 'review')!;
    expect(reviewItem.reviewKey).toBe(`tb:${problem.sourceId}`);

    state = { ...state, textbook: { ...state.textbook, prints: [advancePrint] } };
    // 1/3 のうちに ○ を入力しても 14 日後へ進み、lastStudyDate は未来日にならない
    const graded = recordPrintResults(state, advancePrint.id, { [reviewItem.id]: true }, new Date(2030, 0, 3, 20));
    expect(graded.textbook.reviews[0]).toMatchObject({ stage: 1, due: '2030-01-15' });
    expect(graded.lastStudyDate).toBe('2030-01-03');
  });

  it('先取りプリントは進捗サマリーに先取りとして載る', () => {
    const todayStr = createInitialProgress('light').todayDate;
    const tomorrow = (() => {
      const [y, m, d] = todayStr.split('-').map(Number);
      const t = new Date(y!, m! - 1, d! + 1);
      const p = (n: number) => String(n).padStart(2, '0');
      return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
    })();
    let state = createInitialProgress('light');
    const advancePrint = composePrint(state, 'weekday', tomorrow, 'sum', { createdOn: todayStr });
    state = { ...state, textbook: { ...state.textbook, prints: [advancePrint] } };
    const summary = buildProgressSummaryText(state);
    expect(summary).toContain(`平日版(${tomorrow}・先取り)`);
  });
});

describe('プリント画面の単元選択と同日別単元の分離', () => {
  it('全単元で unitId を直接指定して組み立てられ、元の currentUnitId は変えない', () => {
    for (const unit of UNITS) {
      const print = composePrint(base, 'weekday', '2026-12-30', 'u1', {
        createdOn: '2026-12-30',
        unitId: unit.id,
      });
      expect(print.unitId).toBe(unit.id);
      expect(print.id).toBe(`2026-12-30-weekday-${unit.id}-u1`);
      expect(base.textbook.currentUnitId).toBeNull();
      const roles = print.items.map(roleOf);
      expect(roles.filter((r) => r === 'practice'), unit.id).toHaveLength(PRINT_PLAN.weekday.practice);
      expect(roles.filter((r) => r === 'applied'), unit.id).toHaveLength(PRINT_PLAN.weekday.applied);
      expect(roles.filter((r) => r === 'proof'), unit.id).toHaveLength(1);
      expect(new Set(print.items.map((i) => i.problem.key)).size, unit.id).toBe(print.items.length);
    }
  });

  it('同日・同版で別単元を作ってもIDが衝突せず、先のプリントの印刷済み状態と採点結果を保持する', () => {
    const t1 = new Date(2026, 11, 30, 9);
    const t2 = new Date(2026, 11, 30, 10);
    let state = createInitialProgress('light', t1);

    const ratioPrint = composePrint(state, 'weekday', '2026-12-30', 'same-seed', {
      createdOn: '2026-12-30',
      unitId: 'ratio',
    });
    state = { ...state, textbook: { ...state.textbook, prints: [ratioPrint] } };
    state = markPrintPrinted(state, ratioPrint.id, t1);
    state = recordPrintResults(state, ratioPrint.id, { [ratioPrint.items[0]!.id]: true }, t1);

    const quadPrint = composePrint(state, 'weekday', '2026-12-30', 'same-seed', {
      createdOn: '2026-12-30',
      unitId: 'quadratic-eq',
    });
    expect(quadPrint.id).not.toBe(ratioPrint.id);
    expect(quadPrint.unitId).toBe('quadratic-eq');
    expect(quadPrint.items.every((i) => i.problem.unitId === 'quadratic-eq')).toBe(true);

    state = {
      ...state,
      textbook: { ...state.textbook, prints: [quadPrint, ...state.textbook.prints].slice(0, MAX_PRINTS) },
    };
    state = recordPrintResults(state, quadPrint.id, { [quadPrint.items[0]!.id]: false }, t2);

    const savedRatio = state.textbook.prints.find((p) => p.id === ratioPrint.id)!;
    const savedQuad = state.textbook.prints.find((p) => p.id === quadPrint.id)!;
    expect(savedRatio.printedAt).toBe(t1.toISOString());
    expect(savedRatio.items[0]!.result).toBe(true);
    expect(savedQuad.printedAt).toBeUndefined();
    expect(savedQuad.items[0]!.result).toBe(false);
    expect(state.totalAnswered).toBe(2);
    expect(state.totalCorrect).toBe(1);
    expect(state.textbook.unitStats.ratio?.practiceCorrect).toBe(1);
    expect(state.textbook.unitStats['quadratic-eq']?.practiceAttempts).toBe(1);
    expect(state.textbook.unitStats['quadratic-eq']?.practiceCorrect).toBe(0);
    // 誤答した 2次方程式の問題が3日後の復習予定に入る
    expect(state.textbook.reviews.some((r) => r.unitId === 'quadratic-eq' && r.due === '2027-01-02')).toBe(true);
  });

  it('選択中の単元で翌日分を先取り作成でき、サマリーにも単元名が出る', () => {
    const todayStr = createInitialProgress('light').todayDate;
    const tomorrow = (() => {
      const [y, m, d] = todayStr.split('-').map(Number);
      const t = new Date(y!, m! - 1, d! + 1);
      const p = (n: number) => String(n).padStart(2, '0');
      return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
    })();
    let state = createInitialProgress('light');
    const quadAdvance = composePrint(state, defaultVariantForDate(tomorrow), tomorrow, 'q-adv', {
      createdOn: todayStr,
      unitId: 'quadratic-eq',
    });
    expect(quadAdvance.unitId).toBe('quadratic-eq');
    expect(isAdvancePrint(quadAdvance, todayStr)).toBe(true);
    state = { ...state, textbook: { ...state.textbook, prints: [quadAdvance] } };
    const summary = buildProgressSummaryText(state);
    expect(summary).toContain('2次方程式');
    expect(summary).toContain('先取り');
  });
});
