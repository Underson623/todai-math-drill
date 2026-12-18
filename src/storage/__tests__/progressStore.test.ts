import { afterEach, describe, expect, it } from 'vitest';
import {
  buildProgressSummaryText,
  createInitialProgress,
  getLocalDateString,
  getMasteryRank,
  loadProgress,
  recordAttempt,
  recordSprint10Best,
  STORAGE_KEY,
} from '../progressStore';
import { ALL_MODULE_IDS, DRILL_MODULES } from '../../engine/modules';
import { createSeededRng } from '../../engine/mathUtils';

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe('progressStore', () => {
  it('computes mastery ranks accurately', () => {
    expect(getMasteryRank({ attempts: 0, correct: 0, totalTimeMs: 0 })).toBe('未着手');
    expect(getMasteryRank({ attempts: 3, correct: 3, totalTimeMs: 12000 })).toBe('練習中');
    expect(getMasteryRank({ attempts: 5, correct: 4, totalTimeMs: 50000 })).toBe('定着');
    expect(getMasteryRank({ attempts: 10, correct: 9, totalTimeMs: 65000 })).toBe('瞬殺');
    // 10 attempts, 90% accuracy, but slow (12s avg) stays 定着
    expect(getMasteryRank({ attempts: 10, correct: 9, totalTimeMs: 120000 })).toBe('定着');
  });

  it('tracks streak days, review queue registration, and resolution', () => {
    const rng = createSeededRng(42);
    const problem = DRILL_MODULES[0]!.patterns[0]!.generate(rng);

    const day1 = new Date(2026, 11, 15, 8, 30);
    const day2 = new Date(2026, 11, 16, 8, 30);

    let state = createInitialProgress('light', day1);
    state = recordAttempt(state, problem, false, 6000, day1);
    expect(state.streakDays).toBe(1);
    expect(state.todayAnswered).toBe(1);
    expect(state.reviewQueue).toHaveLength(1);
    expect(state.patternMisses[`${problem.moduleId}:${problem.patternId}`]?.misses).toBe(1);

    // Next day correct answer increments streak and clears review queue entry
    state = recordAttempt(state, problem, true, 4000, day2);
    expect(state.streakDays).toBe(2);
    expect(state.todayAnswered).toBe(1);
    expect(state.totalAnswered).toBe(2);
    expect(state.totalCorrect).toBe(1);
    expect(state.reviewQueue).toHaveLength(0);
  });

  it('updates 10-question sprint best time only when faster', () => {
    let state = createInitialProgress('light');
    state = recordSprint10Best(state, 48000);
    expect(state.bestSprint10Ms).toBe(48000);
    state = recordSprint10Best(state, 52000);
    expect(state.bestSprint10Ms).toBe(48000);
    state = recordSprint10Best(state, 41200);
    expect(state.bestSprint10Ms).toBe(41200);
  });

  it('builds a concise Slack-ready progress summary', () => {
    const rng = createSeededRng(7);
    const prob = DRILL_MODULES[0]!.patterns[1]!.generate(rng);
    let state = createInitialProgress('dark');
    state = recordAttempt(state, prob, false, 7000);
    state = recordAttempt(state, prob, true, 3000);
    state = recordSprint10Best(state, 39500);

    const text = buildProgressSummaryText(state, {
      modeLabel: '10問スプリント',
      answered: 10,
      correct: 9,
      elapsedMs: 39500,
    });
    expect(text).toContain('Math Sprint 学習進捗');
    expect(text).toContain('10問スプリント自己ベスト: 39.5秒');
    expect(text).toContain('平方根・有理化');
    expect(text).toContain('要復習パターン上位');
  });

  it('loads legacy 6-module localStorage data without data loss and initializes new modules', () => {
    const today = getLocalDateString();
    const legacyPayload = {
      version: 1,
      theme: 'dark',
      autoAdvance: false,
      totalAnswered: 30,
      totalCorrect: 24,
      todayDate: today,
      todayAnswered: 12,
      streakDays: 3,
      lastStudyDate: today,
      bestSprint10Ms: 52300,
      moduleStats: {
        'sqrt-rationalize': { attempts: 6, correct: 5, totalTimeMs: 36000 },
        'expand-factor': { attempts: 4, correct: 4, totalTimeMs: 24000 },
        'quadratic-eq': { attempts: 10, correct: 7, totalTimeMs: 50000 },
        'functions-quick': { attempts: 5, correct: 4, totalTimeMs: 30000 },
        'linear-speed': { attempts: 3, correct: 2, totalTimeMs: 18000 },
        'geometry-ratio': { attempts: 2, correct: 2, totalTimeMs: 12000 },
      },
      patternMisses: {
        'quadratic-eq:factor-roots': {
          key: 'quadratic-eq:factor-roots',
          moduleId: 'quadratic-eq',
          patternId: 'factor-roots',
          patternLabel: '因数分解型の2解',
          misses: 2,
          lastMissedAt: '2026-01-01T00:00:00.000Z',
        },
      },
      reviewQueue: [
        {
          signature: 'quadratic-eq:factor:-3:2',
          moduleId: 'quadratic-eq',
          patternId: 'factor-roots',
          patternLabel: '因数分解型の2解',
          addedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };

    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (key: string) => (key === STORAGE_KEY ? JSON.stringify(legacyPayload) : null),
      },
    };

    const loaded = loadProgress();
    expect(loaded.theme).toBe('dark');
    expect(loaded.autoAdvance).toBe(false);
    expect(loaded.totalAnswered).toBe(30);
    expect(loaded.totalCorrect).toBe(24);
    expect(loaded.todayAnswered).toBe(12);
    expect(loaded.bestSprint10Ms).toBe(52300);
    expect(Object.keys(loaded.moduleStats).sort()).toEqual([...ALL_MODULE_IDS].sort());
    expect(loaded.moduleStats['quadratic-eq']).toEqual({
      attempts: 10,
      correct: 7,
      totalTimeMs: 50000,
    });
    expect(loaded.moduleStats['solid-geometry']).toEqual({
      attempts: 0,
      correct: 0,
      totalTimeMs: 0,
    });
    expect(loaded.moduleStats['probability-basic']).toEqual({
      attempts: 0,
      correct: 0,
      totalTimeMs: 0,
    });
    expect(loaded.patternMisses['quadratic-eq:factor-roots']?.misses).toBe(2);
    expect(loaded.reviewQueue).toHaveLength(1);

    // Summary generation works cleanly with 8 modules (omits 0-attempt modules)
    const summary = buildProgressSummaryText(loaded);
    expect(summary).toContain('2次方程式: 70%');
    expect(summary).not.toContain('空間図形と三平方の定理');

    // Recording an attempt on a new module works cleanly
    const rng = createSeededRng(99);
    const solidProb = DRILL_MODULES.find((m) => m.id === 'solid-geometry')!.patterns[0]!.generate(rng);
    const updated = recordAttempt(loaded, solidProb, true, 5000);
    expect(updated.moduleStats['solid-geometry'].attempts).toBe(1);
    expect(updated.totalAnswered).toBe(31);
  });
});
