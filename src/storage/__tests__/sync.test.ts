import { afterEach, describe, expect, it } from 'vitest';
import {
  buildProgressSummaryText,
  createInitialProgress,
  loadProgress,
  recordAttempt,
  recordPrintResults,
  recordTextbookAttempt,
  STORAGE_KEY,
  type PersistedProgress,
} from '../progressStore';
import { buildExport, combineProgress, importData } from '../sync';
import { DRILL_MODULES } from '../../engine/modules';
import { createSeededRng } from '../../engine/mathUtils';
import { problemFromSource, UNITS } from '../../textbook/registry';

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

const at = (day: number, hour = 9) => new Date(2030, 0, day, hour);
const drill = DRILL_MODULES[0]!.patterns[0]!.generate(createSeededRng(1));
const tb = () => problemFromSource(`${UNITS[0]!.id}/${UNITS[0]!.generators[0]!.id}`, 's1')!;
const ok = (r: ReturnType<typeof importData>): PersistedProgress => {
  if (!r.ok) throw new Error(r.message);
  return r.state;
};

function twoDevices() {
  let phone = createInitialProgress('light', at(1));
  phone = recordAttempt(phone, drill, false, 5000, at(1));
  phone = recordAttempt(phone, drill, true, 3000, at(1));
  let pc = createInitialProgress('dark', at(2));
  pc = recordTextbookAttempt(pc, tb(), true, at(2));
  pc = recordTextbookAttempt(pc, tb(), false, at(2));
  return { phone, pc };
}

describe('記録の書き出しと統合', () => {
  it('両方の記録を消さずに合計し、2回読み込んでも増えない', () => {
    const { phone, pc } = twoDevices();
    const file = buildExport(phone, at(2));
    const once = ok(importData(pc, file));
    const twice = ok(importData(once, file));
    expect(combineProgress(once).totalAnswered).toBe(4);
    expect(combineProgress(once).totalCorrect).toBe(2);
    expect(combineProgress(twice)).toEqual(combineProgress(once));
    expect(once.totalAnswered).toBe(pc.totalAnswered);
    expect(once.theme).toBe('dark');
    expect(combineProgress(once).moduleStats[drill.moduleId].attempts).toBe(2);
    expect(combineProgress(once).streakDays).toBe(2);
  });

  it('往復しても二重に数えず、双方が同じ合計になる', () => {
    let { phone, pc } = twoDevices();
    pc = ok(importData(pc, buildExport(phone, at(2))));
    phone = ok(importData(phone, buildExport(pc, at(3))));
    pc = ok(importData(pc, buildExport(phone, at(3))));
    expect(combineProgress(phone).totalAnswered).toBe(4);
    expect(combineProgress(pc).totalAnswered).toBe(4);
    // 自分の書き出しを読んでも変わらない
    expect(combineProgress(ok(importData(pc, buildExport(pc)))).totalAnswered).toBe(4);
  });

  it('解き直した復習は、古いファイルを読んでも復活しない', () => {
    let state = createInitialProgress('light', at(1));
    state = recordAttempt(state, drill, false, 5000, at(1));
    const old = buildExport(state, at(1));
    state = recordAttempt(state, drill, true, 4000, at(4));
    state = recordAttempt(state, drill, true, 4000, at(15));
    expect(state.reviewQueue).toHaveLength(0);
    const merged = ok(importData(state, old));
    expect(merged.reviewQueue).toHaveLength(0);
    expect(merged.textbook.reviews.filter((r) => !r.done)).toHaveLength(0);
  });

  it('プリントの結果を持ち帰れる', () => {
    let pc = createInitialProgress('light', at(1));
    const problem = tb();
    pc = {
      ...pc,
      textbook: {
        ...pc.textbook,
        prints: [{ id: '2030-01-01-a', date: '2030-01-01', variant: 'weekday', unitId: problem.unitId, items: [{ id: 'q1', problem, result: null }] }],
      },
    };
    let phone = ok(importData(createInitialProgress('light', at(1)), buildExport(pc)));
    phone = recordPrintResults(phone, '2030-01-01-a', { q1: true }, at(1));
    pc = ok(importData(pc, buildExport(phone)));
    expect(pc.textbook.prints[0]!.items[0]!.result).toBe(true);
    expect(combineProgress(pc).totalAnswered).toBe(1);
    expect(recordPrintResults(pc, '2030-01-01-a', { q1: false }, at(1)).totalAnswered).toBe(pc.totalAnswered);
  });

  it('壊れたファイルは記録を変えない', () => {
    const { pc } = twoDevices();
    const good = buildExport(twoDevices().phone);
    const data = JSON.parse(good);
    const broken = [
      '',
      'not json',
      good.slice(0, good.length / 2),
      '{"app":"other","format":1}',
      JSON.stringify({ ...data, devices: null }),
      JSON.stringify({ ...data, devices: { x: { totalAnswered: -1 } } }),
      JSON.stringify({ ...data, reviewQueue: [{ moduleId: 'nope' }] }),
      JSON.stringify({ ...data, textbook: {} }),
    ];
    for (const text of broken) {
      const before = JSON.stringify(pc);
      const result = importData(pc, text);
      expect(result.ok, text.slice(0, 60)).toBe(false);
      expect(JSON.stringify(pc)).toBe(before);
    }
  });

  it('統合後のサマリーは合計を示す', () => {
    const { phone, pc } = twoDevices();
    const merged = ok(importData(pc, buildExport(phone, at(2))));
    expect(buildProgressSummaryText(combineProgress(merged))).toContain('累計: 4問');
  });
});

/** 教科書モード追加前の保存形式（値はすべて架空） */
const legacy = (moduleIds: string[]) => ({
  version: 1,
  theme: 'dark',
  autoAdvance: false,
  totalAnswered: 12,
  totalCorrect: 9,
  todayDate: '2030-01-01',
  todayAnswered: 3,
  streakDays: 2,
  lastStudyDate: '2030-01-01',
  bestSprint10Ms: 61000,
  moduleStats: Object.fromEntries(moduleIds.map((id, i) => [id, { attempts: i + 1, correct: i, totalTimeMs: 1000 * (i + 1) }])),
  patternMisses: {
    'quadratic-eq:factor-roots': { key: 'quadratic-eq:factor-roots', moduleId: 'quadratic-eq', patternId: 'factor-roots', patternLabel: '因数分解型の2解', misses: 2, lastMissedAt: '2030-01-01T00:00:00.000Z' },
  },
  reviewQueue: [
    { signature: 'q:1', moduleId: 'quadratic-eq', patternId: 'factor-roots', patternLabel: '因数分解型の2解', addedAt: '2030-01-01T03:00:00.000Z' },
  ],
});

describe('旧データからの移行', () => {
  const six = ['sqrt-rationalize', 'expand-factor', 'quadratic-eq', 'functions-quick', 'linear-speed', 'geometry-ratio'];
  const eight = [...six, 'solid-geometry', 'probability-basic'];

  for (const [name, ids] of [['6単元版', six], ['8単元版', eight]] as const) {
    it(`${name}の履歴を保ったまま追加項目を作る`, () => {
      const raw = legacy([...ids]);
      (globalThis as { window?: unknown }).window = {
        localStorage: { getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(raw) : null) },
      };
      const loaded = loadProgress();
      expect(loaded.totalAnswered).toBe(12);
      expect(loaded.totalCorrect).toBe(9);
      expect(loaded.bestSprint10Ms).toBe(61000);
      expect(loaded.streakDays).toBe(2);
      expect(loaded.theme).toBe('dark');
      for (const id of ids) expect(loaded.moduleStats[id as 'linear-speed']).toEqual(raw.moduleStats[id]);
      expect(loaded.patternMisses).toEqual(raw.patternMisses);
      expect(loaded.reviewQueue).toEqual(raw.reviewQueue);
      expect(loaded.textbook.reviews).toHaveLength(1);
      expect(loaded.textbook.reviews[0]!.key).toBe('drill:quadratic-eq:factor-roots');
      expect(loaded.textbook.reviews[0]!.stage).toBe(0);
      expect(loaded.deviceId).toBeTruthy();
      expect(loaded.peers).toEqual({});
    });
  }
});
