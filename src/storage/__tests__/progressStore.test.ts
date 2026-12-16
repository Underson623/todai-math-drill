import { describe, expect, it } from 'vitest';
import {
  buildProgressSummaryText,
  createInitialProgress,
  getMasteryRank,
  recordAttempt,
  recordSprint10Best,
} from '../progressStore';
import { DRILL_MODULES } from '../../engine/modules';
import { createSeededRng } from '../../engine/mathUtils';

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
});
