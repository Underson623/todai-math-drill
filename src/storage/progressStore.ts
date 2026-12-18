import type { ModuleId, Problem } from '../engine/types';
import { ALL_MODULE_IDS, DRILL_MODULES, getModuleById } from '../engine/modules';

export type ThemeMode = 'light' | 'dark';

export type DrillMode = 'sprint10' | 'endless3m' | 'endless5m' | 'revenge' | 'custom';

export type MasteryRank = '未着手' | '練習中' | '定着' | '瞬殺';

export interface ModuleStat {
  attempts: number;
  correct: number;
  totalTimeMs: number;
}

export interface PatternMissRecord {
  key: string;
  moduleId: ModuleId;
  patternId: string;
  patternLabel: string;
  misses: number;
  lastMissedAt: string;
}

export interface ReviewQueueItem {
  signature: string;
  moduleId: ModuleId;
  patternId: string;
  patternLabel: string;
  addedAt: string;
}

export interface PersistedProgress {
  version: 1;
  theme: ThemeMode;
  autoAdvance: boolean;
  totalAnswered: number;
  totalCorrect: number;
  todayDate: string;
  todayAnswered: number;
  streakDays: number;
  lastStudyDate: string | null;
  bestSprint10Ms: number | null;
  moduleStats: Record<ModuleId, ModuleStat>;
  patternMisses: Record<string, PatternMissRecord>;
  reviewQueue: ReviewQueueItem[];
}

export const STORAGE_KEY = 'math-sprint-progress-v1';

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateString(date: Date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateString(prev);
}

export function createInitialModuleStats(): Record<ModuleId, ModuleStat> {
  return {
    'sqrt-rationalize': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'expand-factor': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'quadratic-eq': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'functions-quick': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'linear-speed': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'geometry-ratio': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'solid-geometry': { attempts: 0, correct: 0, totalTimeMs: 0 },
    'probability-basic': { attempts: 0, correct: 0, totalTimeMs: 0 },
  };
}

export function createInitialProgress(
  theme: ThemeMode = 'light',
  now: Date = new Date(),
): PersistedProgress {
  return {
    version: 1,
    theme,
    autoAdvance: true,
    totalAnswered: 0,
    totalCorrect: 0,
    todayDate: getLocalDateString(now),
    todayAnswered: 0,
    streakDays: 0,
    lastStudyDate: null,
    bestSprint10Ms: null,
    moduleStats: createInitialModuleStats(),
    patternMisses: {},
    reviewQueue: [],
  };
}

export function loadProgress(): PersistedProgress {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const fallbackTheme: ThemeMode = prefersDark ? 'dark' : 'light';
  const initial = createInitialProgress(fallbackTheme);

  if (typeof window === 'undefined' || !window.localStorage) {
    return initial;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    if (parsed.version !== 1) return initial;

    const today = getLocalDateString();
    const sameDay = parsed.todayDate === today;

    const mergedStats = createInitialModuleStats();
    if (parsed.moduleStats) {
      for (const id of ALL_MODULE_IDS) {
        const s = parsed.moduleStats[id];
        if (s && typeof s.attempts === 'number') {
          mergedStats[id] = {
            attempts: Math.max(0, s.attempts),
            correct: Math.max(0, s.correct ?? 0),
            totalTimeMs: Math.max(0, s.totalTimeMs ?? 0),
          };
        }
      }
    }

    return {
      version: 1,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      autoAdvance: typeof parsed.autoAdvance === 'boolean' ? parsed.autoAdvance : true,
      totalAnswered: Math.max(0, parsed.totalAnswered ?? 0),
      totalCorrect: Math.max(0, parsed.totalCorrect ?? 0),
      todayDate: today,
      todayAnswered: sameDay ? Math.max(0, parsed.todayAnswered ?? 0) : 0,
      streakDays: Math.max(0, parsed.streakDays ?? 0),
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : null,
      bestSprint10Ms:
        typeof parsed.bestSprint10Ms === 'number' && parsed.bestSprint10Ms > 0
          ? parsed.bestSprint10Ms
          : null,
      moduleStats: mergedStats,
      patternMisses:
        parsed.patternMisses &&
        typeof parsed.patternMisses === 'object' &&
        !Array.isArray(parsed.patternMisses)
          ? parsed.patternMisses
          : {},
      reviewQueue: Array.isArray(parsed.reviewQueue) ? parsed.reviewQueue.slice(0, 60) : [],
    };
  } catch {
    return initial;
  }
}

export function saveProgress(state: PersistedProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function recordAttempt(
  state: PersistedProgress,
  problem: Problem,
  isCorrect: boolean,
  elapsedMs: number,
  now: Date = new Date(),
): PersistedProgress {
  const clampedMs = Math.max(100, Math.min(elapsedMs, 180_000));
  const today = getLocalDateString(now);
  const yesterday = getPreviousDateString(now);

  let nextStreak = state.streakDays;
  if (state.lastStudyDate === today) {
    nextStreak = Math.max(1, state.streakDays);
  } else if (state.lastStudyDate === yesterday) {
    nextStreak = state.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  const nextTodayAnswered = state.todayDate === today ? state.todayAnswered + 1 : 1;
  const prevMod = state.moduleStats[problem.moduleId];
  const nextModuleStats: Record<ModuleId, ModuleStat> = {
    ...state.moduleStats,
    [problem.moduleId]: {
      attempts: prevMod.attempts + 1,
      correct: prevMod.correct + (isCorrect ? 1 : 0),
      totalTimeMs: prevMod.totalTimeMs + clampedMs,
    },
  };

  const patternKey = `${problem.moduleId}:${problem.patternId}`;
  const nextPatternMisses = { ...state.patternMisses };
  let nextReviewQueue = [...state.reviewQueue];

  if (!isCorrect) {
    const prevMiss = nextPatternMisses[patternKey];
    nextPatternMisses[patternKey] = {
      key: patternKey,
      moduleId: problem.moduleId,
      patternId: problem.patternId,
      patternLabel: problem.patternLabel,
      misses: (prevMiss?.misses ?? 0) + 1,
      lastMissedAt: now.toISOString(),
    };
    const exists = nextReviewQueue.some(
      (item) => item.moduleId === problem.moduleId && item.patternId === problem.patternId && item.signature === problem.signature,
    );
    if (!exists) {
      nextReviewQueue = [
        {
          signature: problem.signature,
          moduleId: problem.moduleId,
          patternId: problem.patternId,
          patternLabel: problem.patternLabel,
          addedAt: now.toISOString(),
        },
        ...nextReviewQueue,
      ].slice(0, 60);
    }
  } else {
    // Remove matching signature or one matching pattern entry from review queue
    const idxSig = nextReviewQueue.findIndex((i) => i.signature === problem.signature);
    if (idxSig >= 0) {
      nextReviewQueue.splice(idxSig, 1);
    } else {
      const idxPat = nextReviewQueue.findIndex(
        (i) => i.moduleId === problem.moduleId && i.patternId === problem.patternId,
      );
      if (idxPat >= 0) {
        nextReviewQueue.splice(idxPat, 1);
      }
    }
  }

  return {
    ...state,
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (isCorrect ? 1 : 0),
    todayDate: today,
    todayAnswered: nextTodayAnswered,
    streakDays: nextStreak,
    lastStudyDate: today,
    moduleStats: nextModuleStats,
    patternMisses: nextPatternMisses,
    reviewQueue: nextReviewQueue,
  };
}

export function recordSprint10Best(
  state: PersistedProgress,
  elapsedMs: number,
): PersistedProgress {
  if (elapsedMs <= 0) return state;
  if (state.bestSprint10Ms === null || elapsedMs < state.bestSprint10Ms) {
    return { ...state, bestSprint10Ms: Math.round(elapsedMs) };
  }
  return state;
}

export function getMasteryRank(stat: ModuleStat): MasteryRank {
  if (stat.attempts === 0) return '未着手';
  const acc = stat.correct / stat.attempts;
  const avgSec = stat.totalTimeMs / stat.attempts / 1000;
  if (stat.attempts >= 10 && acc >= 0.9 && avgSec <= 8) return '瞬殺';
  if (stat.attempts >= 5 && acc >= 0.8) return '定着';
  return '練習中';
}

export function formatDurationMs(ms: number): string {
  const totalSec = ms / 1000;
  if (totalSec < 60) {
    return `${totalSec.toFixed(1)}秒`;
  }
  const mins = Math.floor(totalSec / 60);
  const remSec = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${mins}分${remSec}秒`;
}

export function formatTimerClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface SessionSummaryInfo {
  modeLabel: string;
  answered: number;
  correct: number;
  elapsedMs: number;
}

export function buildProgressSummaryText(
  state: PersistedProgress,
  session?: SessionSummaryInfo,
): string {
  const today = getLocalDateString();
  const overallAcc =
    state.totalAnswered > 0
      ? Math.round((state.totalCorrect / state.totalAnswered) * 100)
      : 0;

  const lines: string[] = [
    `[Math Sprint 学習進捗 ${today}]`,
    `本日: ${state.todayAnswered}問 / 累計: ${state.totalAnswered}問 (正答率 ${overallAcc}%) / 連続: ${state.streakDays}日`,
  ];

  if (state.bestSprint10Ms !== null) {
    lines.push(`10問スプリント自己ベスト: ${formatDurationMs(state.bestSprint10Ms)}`);
  }

  if (session && session.answered > 0) {
    const sAcc = Math.round((session.correct / session.answered) * 100);
    lines.push(
      `今回 (${session.modeLabel}): ${session.correct}/${session.answered}問正解 (${sAcc}%) / ${formatDurationMs(session.elapsedMs)}`,
    );
  }

  const attemptedModules = DRILL_MODULES.filter((m) => state.moduleStats[m.id].attempts > 0);
  if (attemptedModules.length > 0) {
    lines.push('--- 単元別 ---');
    for (const mod of attemptedModules) {
      const s = state.moduleStats[mod.id];
      const acc = Math.round((s.correct / s.attempts) * 100);
      const avgSec = (s.totalTimeMs / s.attempts / 1000).toFixed(1);
      const rank = getMasteryRank(s);
      lines.push(`・${mod.title}: ${acc}% (${s.correct}/${s.attempts}問, 平均${avgSec}秒) [${rank}]`);
    }
  }

  const topMisses = Object.values(state.patternMisses)
    .filter((p) => p.misses > 0)
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 3);

  if (topMisses.length > 0) {
    lines.push('--- 要復習パターン上位 ---');
    for (const item of topMisses) {
      const modTitle = getModuleById(item.moduleId).shortTitle;
      lines.push(`・${modTitle} / ${item.patternLabel} (誤答 ${item.misses}回)`);
    }
  }

  return lines.join('\n');
}
