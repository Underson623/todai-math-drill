import { afterEach, describe, expect, it } from 'vitest';
import {
  buildProgressSummaryText,
  createInitialProgress,
  loadProgress,
  markPrintPrinted,
  recordAttempt,
  recordPrintResults,
  recordTextbookAttempt,
  saveProgress,
  STORAGE_KEY,
  type PersistedProgress,
} from '../progressStore';
import { buildExport, combineProgress, importData } from '../sync';
import { DRILL_MODULES } from '../../engine/modules';
import { createSeededRng } from '../../engine/mathUtils';
import { composePrint } from '../../textbook/print';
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

  it('今日分と翌日先取りプリントを2台で統合しても重複せず、印刷・作成情報を保つ', () => {
    let pc = { ...createInitialProgress('light', at(1)), deviceId: 'pc-1' };
    const todayPrint = composePrint(pc, 'weekday', '2030-01-01', 'd1', { createdOn: '2030-01-01' });
    pc = { ...pc, textbook: { ...pc.textbook, prints: [todayPrint] } };
    pc = markPrintPrinted(pc, todayPrint.id, at(1, 9));
    const tomorrowPrint = composePrint(pc, 'weekday', '2030-01-02', 'd2', { createdOn: '2030-01-01' });
    pc = { ...pc, textbook: { ...pc.textbook, prints: [tomorrowPrint, ...pc.textbook.prints] } };

    // PC からスマホへ持ち出し、両端末で同じ翌日分を採点してから統合する
    let phone = ok(importData({ ...createInitialProgress('light', at(1)), deviceId: 'phone-1' }, buildExport(pc, at(1, 10))));
    const ids = tomorrowPrint.items.map((i) => i.id);
    pc = recordPrintResults(pc, tomorrowPrint.id, Object.fromEntries(ids.map((id) => [id, true])), at(1, 11));
    phone = recordPrintResults(phone, tomorrowPrint.id, Object.fromEntries(ids.map((id) => [id, false])), at(1, 12));
    phone = markPrintPrinted(phone, tomorrowPrint.id, at(1, 12));

    const mergedPc = ok(importData(pc, buildExport(phone, at(1, 13))));
    const mergedAgain = ok(importData(mergedPc, buildExport(phone, at(1, 13))));
    expect(mergedPc.textbook.prints).toHaveLength(2);
    const mergedToday = mergedPc.textbook.prints.find((p) => p.id === todayPrint.id)!;
    const mergedTomorrow = mergedPc.textbook.prints.find((p) => p.id === tomorrowPrint.id)!;
    expect(mergedToday.printedAt).toBe(at(1, 9).toISOString());
    expect(mergedTomorrow.createdOn).toBe('2030-01-01');
    expect(mergedTomorrow.printedAt).toBe(at(1, 12).toISOString());
    // 後から入力したスマホ側の結果を採用し、解答数は1回分だけ数える
    expect(mergedTomorrow.items.every((i) => i.result === false)).toBe(true);
    expect(combineProgress(mergedPc).totalAnswered).toBe(ids.length);
    expect(combineProgress(mergedPc).totalCorrect).toBe(0);
    expect(combineProgress(mergedAgain).totalAnswered).toBe(ids.length);
  });

  it('localStorage への保存と読み込みで先取り情報と旧形式プリントの両方を維持する', () => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    };
    let state = createInitialProgress('light', at(1));
    const legacyPrint = composePrint(state, 'weekday', '2030-01-01', 'old');
    const advancePrint = composePrint(state, 'holiday', '2030-01-02', 'new', { createdOn: '2030-01-01' });
    state = { ...state, textbook: { ...state.textbook, prints: [advancePrint, legacyPrint] } };
    state = markPrintPrinted(state, advancePrint.id, at(1, 15));
    saveProgress(state);

    const reloaded = loadProgress();
    expect(reloaded.textbook.prints).toHaveLength(2);
    const loadedAdv = reloaded.textbook.prints.find((p) => p.id === advancePrint.id)!;
    const loadedOld = reloaded.textbook.prints.find((p) => p.id === legacyPrint.id)!;
    expect(loadedAdv.createdOn).toBe('2030-01-01');
    expect(loadedAdv.printedAt).toBe(at(1, 15).toISOString());
    expect(loadedOld.createdOn).toBeUndefined();
    expect(loadedOld.printedAt).toBeUndefined();
  });

  it('同日・同版・別単元のプリントを2台で統合しても重複せず、それぞれの採点と印刷状態を保つ', () => {
    let pc = { ...createInitialProgress('light', at(1)), deviceId: 'pc-u' };
    const ratioPrint = composePrint(pc, 'weekday', '2030-01-01', 'same', {
      createdOn: '2030-01-01',
      unitId: 'ratio',
    });
    const quadPrint = composePrint(pc, 'weekday', '2030-01-01', 'same', {
      createdOn: '2030-01-01',
      unitId: 'quadratic-eq',
    });
    expect(ratioPrint.id).not.toBe(quadPrint.id);
    pc = { ...pc, textbook: { ...pc.textbook, prints: [quadPrint, ratioPrint] } };
    pc = markPrintPrinted(pc, ratioPrint.id, at(1, 9));

    let phone = ok(
      importData({ ...createInitialProgress('light', at(1)), deviceId: 'phone-u' }, buildExport(pc, at(1, 10))),
    );
    const ratioIds = ratioPrint.items.map((i) => i.id);
    const quadIds = quadPrint.items.map((i) => i.id);
    // PC とスマホ両方で比と割合を入力し、スマホだけ 2次方程式を入力する
    pc = recordPrintResults(pc, ratioPrint.id, Object.fromEntries(ratioIds.map((id) => [id, true])), at(1, 11));
    phone = recordPrintResults(phone, ratioPrint.id, Object.fromEntries(ratioIds.map((id) => [id, true])), at(1, 12));
    phone = recordPrintResults(phone, quadPrint.id, Object.fromEntries(quadIds.map((id) => [id, false])), at(1, 13));
    phone = markPrintPrinted(phone, quadPrint.id, at(1, 13));

    const merged = ok(importData(pc, buildExport(phone, at(1, 14))));
    const mergedAgain = ok(importData(merged, buildExport(phone, at(1, 14))));
    expect(merged.textbook.prints).toHaveLength(2);
    const savedRatio = merged.textbook.prints.find((p) => p.id === ratioPrint.id)!;
    const savedQuad = merged.textbook.prints.find((p) => p.id === quadPrint.id)!;
    expect(savedRatio.printedAt).toBe(at(1, 9).toISOString());
    expect(savedRatio.items.every((i) => i.result === true)).toBe(true);
    expect(savedQuad.printedAt).toBe(at(1, 13).toISOString());
    expect(savedQuad.items.every((i) => i.result === false)).toBe(true);
    const combined = combineProgress(merged);
    expect(combined.totalAnswered).toBe(ratioIds.length + quadIds.length);
    expect(combined.totalCorrect).toBe(ratioIds.length);
    expect(combineProgress(mergedAgain).totalAnswered).toBe(ratioIds.length + quadIds.length);
  });

  it('PR#5以前・PR#5形式・単元ID付き新形式のプリントが混在しても読み込みと統合が壊れない', () => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    };
    const baseState = { ...createInitialProgress('light', at(1)), deviceId: 'dev-compat' };
    const prePr5Print = {
      ...composePrint(baseState, 'weekday', '2029-12-28', 'legacy1', { unitId: 'ratio' }),
      id: '2029-12-28-weekday-legacy1',
    };
    delete prePr5Print.createdOn;
    const pr5Print = {
      ...composePrint(baseState, 'weekday', '2029-12-29', 'pr5seed', {
        createdOn: '2029-12-28',
        unitId: 'expand-factor',
      }),
      id: '2029-12-29-weekday-pr5seed',
      printedAt: at(1, 8).toISOString(),
    };
    const newPrint = composePrint(baseState, 'weekday', '2030-01-01', 'new1', {
      createdOn: '2030-01-01',
      unitId: 'quadratic-eq',
    });
    const saved = {
      ...baseState,
      textbook: { ...baseState.textbook, prints: [newPrint, pr5Print, prePr5Print] },
    };
    saveProgress(saved);

    const reloaded = loadProgress();
    expect(reloaded.textbook.prints.map((p) => p.id)).toEqual([
      newPrint.id,
      pr5Print.id,
      prePr5Print.id,
    ]);
    const peer = ok(
      importData({ ...createInitialProgress('light', at(1)), deviceId: 'dev-peer' }, buildExport(reloaded, at(1, 10))),
    );
    expect(peer.textbook.prints.map((p) => p.id)).toContain(prePr5Print.id);
    expect(peer.textbook.prints.map((p) => p.id)).toContain(pr5Print.id);
    expect(peer.textbook.prints.map((p) => p.id)).toContain(newPrint.id);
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
