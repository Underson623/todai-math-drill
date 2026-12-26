/** 今日のプリントに混ぜる単元と、2台で記録を統合するときの数え方 */
import { describe, expect, it } from 'vitest';
import { getModuleById } from '../../engine/modules';
import {
  createInitialProgress,
  recordAttempt,
  recordPrintResults,
  recordTextbookAttempt,
  type PersistedProgress,
} from '../../storage/progressStore';
import { buildExport, combineProgress, importData } from '../../storage/sync';
import { composePrint, learnedUnitIds, PRINT_PLAN, roleOf } from '../print';
import { problemFromSource, UNITS } from '../registry';
import { makeRng } from '../rng';

const base = createInitialProgress('light', new Date(2030, 0, 1));
const on = (day: number, hour = 9) => new Date(2030, 0, day, hour);
const at = (state: PersistedProgress, unitId: string): PersistedProgress => ({
  ...state,
  textbook: { ...state.textbook, currentUnitId: unitId },
});
const solveDrill = (state: PersistedProgress, moduleId: Parameters<typeof getModuleById>[0], patternId: string) => {
  const q = getModuleById(moduleId).patterns.find((p) => p.id === patternId)!.generate(makeRng(1));
  return recordAttempt(state, q, true, 1000, on(1));
};

describe('今日のプリントに混ぜる単元', () => {
  const lessonOnly: PersistedProgress = {
    ...base,
    textbook: {
      ...base.textbook,
      unitStats: Object.fromEntries(
        UNITS.map((u) => [
          u.id,
          { lessonSeen: true, practiceAttempts: 0, practiceCorrect: 0, appliedAttempts: 0, appliedCorrect: 0 },
        ]),
      ),
    },
  };

  for (const [name, state] of [['学習記録なし', base], ['公式を開いただけ', lessonOnly]] as const) {
    for (const variant of ['weekday', 'holiday'] as const) {
      it(`${name}・${variant}: 全問が現在の単元で、ページの問題数は変わらない`, () => {
        const plan = PRINT_PLAN[variant];
        for (const unit of UNITS) {
          for (let seed = 0; seed < 60; seed += 1) {
            const print = composePrint(at(state, unit.id), variant, '2030-01-01', `s${seed}`);
            expect(print.items.map((i) => i.problem.unitId).filter((id) => id !== unit.id), unit.id).toEqual([]);
            const roles = print.items.map(roleOf);
            expect(roles.filter((r) => r === 'practice'), unit.id).toHaveLength(plan.practice);
            expect(roles.filter((r) => r === 'applied'), unit.id).toHaveLength(plan.applied);
            expect(roles.filter((r) => r === 'proof'), unit.id).toHaveLength(1);
            expect(new Set(print.items.map((i) => i.problem.key)).size, unit.id).toBe(print.items.length);
          }
        }
      });
    }
  }

  it('教科書かドリルで解いた単元だけが、現在の単元に混ざる', () => {
    const solved = problemFromSource('similarity/parallel', 'a')!;
    let state = recordTextbookAttempt(base, solved, true, on(1));
    state = solveDrill(state, 'sqrt-rationalize', 'simplify');
    expect([...learnedUnitIds(state)].sort()).toEqual(['similarity', 'square-root']);
    const allowed = new Set(['ratio', 'similarity', 'square-root']);
    const mixed = new Set<string>();
    for (let seed = 0; seed < 200; seed += 1) {
      for (const item of composePrint(at(state, 'ratio'), 'holiday', '2030-01-02', `s${seed}`).items) {
        expect(allowed, item.problem.sourceId).toContain(item.problem.unitId);
        mixed.add(item.problem.unitId);
      }
    }
    expect([...mixed].sort()).toEqual([...allowed].sort());
  });

  it('基本の計算ドリルだけでは数I を解いたことにしない', () => {
    const state = solveDrill(solveDrill(base, 'expand-factor', 'factor-basic'), 'functions-quick', 'quad-range');
    expect([...learnedUnitIds(state)].sort()).toEqual(['expand-factor', 'quadratic-function']);
  });

  it('以前の記録は、誤答の記録と単元が1つに決まる分野から読み取る', () => {
    const old: PersistedProgress = {
      ...base,
      moduleStats: { ...base.moduleStats, 'quadratic-eq': { attempts: 3, correct: 3, totalTimeMs: 3000 } },
      patternMisses: {
        'geometry-ratio:pythagoras': {
          key: 'geometry-ratio:pythagoras',
          moduleId: 'geometry-ratio',
          patternId: 'pythagoras',
          patternLabel: '三平方',
          misses: 1,
          lastMissedAt: on(1).toISOString(),
        },
      },
    };
    const learned = learnedUnitIds(old);
    expect(learned).toContain('pythagorean');
    expect(learned).not.toContain('math1-expressions');
  });
});

describe('2台で同じプリントの結果を入力する', () => {
  const desk: PersistedProgress = { ...createInitialProgress('light', on(1)), deviceId: 'desk' };
  const print = composePrint(at(desk, 'ratio'), 'weekday', '2030-01-02', 'p');
  const withPrint = { ...desk, textbook: { ...desk.textbook, prints: [print] } };
  const merge = (into: PersistedProgress, from: PersistedProgress) => {
    const result = importData(into, buildExport(from, on(3)));
    if (!result.ok) throw new Error(result.message);
    return result.state;
  };
  const phone = merge({ ...createInitialProgress('light', on(1)), deviceId: 'phone' }, withPrint);
  const ids = print.items.map((i) => i.id);
  const enter = (state: PersistedProgress, list: string[], correct: boolean, when: Date) =>
    recordPrintResults(state, print.id, Object.fromEntries(list.map((id) => [id, correct])), when);
  const counts = (state: PersistedProgress) => {
    const c = combineProgress(state);
    const stats = Object.values(c.textbook.unitStats);
    return {
      answered: c.totalAnswered,
      correct: c.totalCorrect,
      today: c.todayAnswered,
      units: stats.reduce((n, s) => n + s.practiceAttempts + s.appliedAttempts, 0),
      unitCorrect: stats.reduce((n, s) => n + s.practiceCorrect + s.appliedCorrect, 0),
    };
  };
  const all = (n: number, ok = n) => ({ answered: n, correct: ok, today: n, units: n, unitCorrect: ok });

  it('どちらの順に読み込んでも1回分になり、読み直しても増えない', () => {
    const a = enter(withPrint, ids, true, on(2, 10));
    const b = enter(phone, ids, true, on(2, 11));
    const ab = merge(a, b);
    const ba = merge(b, a);
    const expected = all(ids.length);
    expect(counts({ ...ab, todayDate: '2030-01-02' })).toEqual(expected);
    expect(counts({ ...ba, todayDate: '2030-01-02' })).toEqual(expected);
    expect(counts({ ...merge(ab, b), todayDate: '2030-01-02' })).toEqual(expected);
    expect(counts({ ...merge(ba, ab), todayDate: '2030-01-02' })).toEqual(expected);
  });

  it('結果が食い違うときは、後から入力した方を両方の端末で採る', () => {
    const a = enter(withPrint, ids, true, on(2, 10));
    const b = enter(phone, ids, false, on(2, 11));
    for (const state of [merge(a, b), merge(b, a)]) {
      expect(state.textbook.prints[0]!.items.map((i) => i.result)).toEqual(ids.map(() => false));
      expect(counts({ ...state, todayDate: '2030-01-02' })).toEqual(all(ids.length, 0));
    }
  });

  it('一部だけ重なる場合は、重なった問題だけを1回にする', () => {
    const a = enter(withPrint, ids.slice(0, 5), true, on(2, 10));
    const b = enter(phone, ids.slice(3, 8), true, on(2, 11));
    expect(counts({ ...merge(a, b), todayDate: '2030-01-02' })).toEqual(all(8));
  });

  it('プリントが一覧から消えた後でも二重に数えない', () => {
    const a = enter(withPrint, ids, true, on(2, 10));
    const b = enter(phone, ids, true, on(2, 11));
    const cleared = { ...a, textbook: { ...a.textbook, prints: [] } };
    expect(counts({ ...merge(cleared, b), todayDate: '2030-01-02' })).toEqual(all(ids.length));
  });

  it('入力記録のない以前の書き出しは、そのまま合計する', () => {
    const a = enter(withPrint, ids, true, on(2, 10));
    const b = enter(phone, ids, true, on(2, 11));
    const file = JSON.parse(buildExport(b, on(3)));
    for (const d of Object.values(file.devices) as Record<string, unknown>[]) {
      delete d.printLog;
      delete d.solvedPatterns;
    }
    const result = importData(a, JSON.stringify(file));
    expect(result.ok).toBe(true);
    if (result.ok) expect(combineProgress(result.state).totalAnswered).toBe(ids.length * 2);
  });

  it('ドリルで解いた記録は、統合した端末のプリントにも使える', () => {
    const solved = { ...solveDrill(phone, 'sqrt-rationalize', 'simplify') };
    expect(learnedUnitIds(combineProgress(merge(withPrint, solved)))).toContain('square-root');
  });
});

describe('食い違う結果を統合したときの復習項目', () => {
  const desk: PersistedProgress = { ...createInitialProgress('light', on(1)), deviceId: 'desk' };
  const print = composePrint(at(desk, 'ratio'), 'weekday', '2030-01-02', 'p');
  const withPrint = { ...desk, textbook: { ...desk.textbook, prints: [print] } };
  const merge = (into: PersistedProgress, from: PersistedProgress) => {
    const result = importData(into, buildExport(from, on(3)));
    if (!result.ok) throw new Error(result.message);
    return result.state;
  };
  const fresh = (deviceId: string): PersistedProgress => ({ ...createInitialProgress('light', on(1)), deviceId });
  const phone = merge(fresh('phone'), withPrint);
  const enter = (state: PersistedProgress, correct: boolean, when: Date) =>
    recordPrintResults(state, print.id, Object.fromEntries(print.items.map((i) => [i.id, correct])), when);
  const first = print.items[0]!.problem;
  const keys = (state: PersistedProgress) => state.textbook.reviews.map((r) => r.key).sort();

  it('後の正解で上書きされた誤答だけが理由の予定は、どちらの端末でも外れる', () => {
    const a = enter(withPrint, false, on(2, 10));
    const b = enter(phone, true, on(2, 11));
    expect(keys(a).length).toBeGreaterThan(0);
    expect(keys(merge(a, b))).toEqual([]);
    expect(keys(merge(b, a))).toEqual([]);
    expect(keys(merge(merge(b, a), a))).toEqual([]);
  });

  it('誤答を先に取り込んでいた3台目でも外れる', () => {
    const a = enter(withPrint, false, on(2, 10));
    const b = enter(phone, true, on(2, 11));
    expect(keys(merge(merge(fresh('tablet'), a), b))).toEqual([]);
  });

  it('後から入力した方が誤答なら、予定は残る', () => {
    const a = enter(withPrint, true, on(2, 10));
    const b = enter(phone, false, on(2, 11));
    expect(keys(merge(a, b))).toEqual(keys(b));
    expect(keys(merge(b, a))).toEqual(keys(b));
  });

  it('プリントの前から同じ端末にあった予定は残る', () => {
    const a = enter(recordTextbookAttempt(withPrint, first, false, on(1)), false, on(2, 10));
    const b = enter(phone, true, on(2, 11));
    for (const state of [merge(a, b), merge(b, a)]) expect(keys(state)).toEqual([`tb:${first.sourceId}`]);
  });

  it('もう一方の端末がほかの理由で持つ予定は残る', () => {
    const own = recordTextbookAttempt(phone, first, false, on(1));
    const a = enter(withPrint, false, on(2, 10));
    const b = enter(own, true, on(2, 11));
    for (const state of [merge(a, b), merge(b, a), merge(merge(merge(fresh('tablet'), own), a), b)]) {
      expect(keys(state)).toEqual([`tb:${first.sourceId}`]);
    }
  });

  it('プリントの後に教科書でも間違えた予定は残る', () => {
    const a = recordTextbookAttempt(enter(withPrint, false, on(2, 10)), first, false, on(2, 12));
    const b = enter(phone, true, on(2, 11));
    for (const state of [merge(a, b), merge(b, a)]) expect(keys(state)).toEqual([`tb:${first.sourceId}`]);
  });
});
