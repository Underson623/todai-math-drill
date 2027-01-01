import type { ModuleId, Problem } from '../engine/types';
import { ALL_MODULE_IDS, DRILL_MODULES, getModuleById } from '../engine/modules';
import {
  appliedDone,
  applyReview,
  bumpUnitStat,
  createTextbookState,
  dueReviews,
  parseTextbookState,
  unitStage,
} from '../textbook/state';
import type { TextbookState } from '../textbook/state';
import { UNITS, unitIdForDrill } from '../textbook/registry';
import { isAdvancePrint } from '../textbook/print';
import type { TbProblem } from '../textbook/types';
import { newDeviceId, parsePeers, queueKey, parsePrintLog, parseSolved, trimPrintLog, type PrintLogEntry } from './sync';
import type { DeviceSnapshot } from './sync';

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
  /** 教科書モードと今日のプリント（追加項目。無ければ読み込み時に作る） */
  textbook: TextbookState;
  /** この端末の識別子（記録の統合で二重に数えないため） */
  deviceId: string;
  /** 読み込んだ他の端末の集計 */
  peers: Record<string, DeviceSnapshot>;
  /** ドリルで解いたことのあるパターン（'moduleId:patternId'） */
  solvedPatterns: string[];
  /** この端末で数えたプリントの結果。キーは 'プリントID|問題ID'。2台で入力しても1回にする */
  printLog: Record<string, PrintLogEntry>;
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
    textbook: createTextbookState(),
    deviceId: newDeviceId(),
    peers: {},
    solvedPatterns: [],
    printLog: {},
  };
}

/** 教科書モード追加前の履歴にある復習キューから、3日後・14日後の予定を作る */
function migrateTextbook(queue: ReviewQueueItem[]): TextbookState {
  let state = createTextbookState();
  // 古い順に適用し、同じパターンは新しい誤答日を残す
  for (const item of [...queue].reverse()) {
    const added = new Date(item.addedAt);
    if (Number.isNaN(added.getTime())) continue;
    const drill = `${item.moduleId}:${item.patternId}`;
    state = {
      ...state,
      reviews: applyReview(
        state.reviews,
        {
          key: `drill:${drill}`,
          sourceId: drill,
          unitId: unitIdForDrill(drill),
          label: item.patternLabel,
        },
        false,
        getLocalDateString(added),
      ),
    };
  }
  return state;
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

    const reviewQueue = Array.isArray(parsed.reviewQueue) ? parsed.reviewQueue.slice(0, 60) : [];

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
      reviewQueue,
      textbook: parsed.textbook
        ? parseTextbookState(parsed.textbook)
        : migrateTextbook(reviewQueue),
      deviceId: typeof parsed.deviceId === 'string' ? parsed.deviceId : initial.deviceId,
      peers: parsePeers(parsed.peers),
      solvedPatterns: parseSolved(parsed.solvedPatterns),
      printLog: parsePrintLog(parsed.printLog),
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

function trimResolved(
  prev: Record<string, string>,
  removed: ReviewQueueItem[],
  now: Date,
): Record<string, string> {
  if (removed.length === 0) return prev;
  const next = { ...prev };
  for (const item of removed) next[queueKey(item)] = now.toISOString();
  return Object.fromEntries(
    Object.entries(next)
      .sort((a, b) => b[1].localeCompare(a[1]))
      .slice(0, 300),
  );
}

/** 解答数・正答数・連続日数を進める（時間は扱わない） */
function countAnswer(state: PersistedProgress, isCorrect: boolean, now: Date): PersistedProgress {
  const today = getLocalDateString(now);
  let streak = 1;
  if (state.lastStudyDate === today) streak = Math.max(1, state.streakDays);
  else if (state.lastStudyDate === getPreviousDateString(now)) streak = state.streakDays + 1;
  return {
    ...state,
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (isCorrect ? 1 : 0),
    todayDate: today,
    todayAnswered: state.todayDate === today ? state.todayAnswered + 1 : 1,
    streakDays: streak,
    lastStudyDate: today,
  };
}

/** 教科書の練習・応用と、紙のプリントの結果を記録する */
export function recordTextbookAttempt(
  state: PersistedProgress,
  problem: TbProblem,
  isCorrect: boolean,
  now: Date = new Date(),
  /** 復習として出題したときの予定。代わりの問題で解き直しても、この予定が進む・戻る */
  reviewKey?: string,
  /** 紙のプリントの結果なら、その printLog のキー */
  printKey?: string,
  /** 先取りプリントの正答判定で使う基準日。誤答は当日から3日後に設定する */
  reviewDate?: string,
): PersistedProgress {
  const next = countAnswer(state, isCorrect, now);
  const today = getLocalDateString(now);
  const effectiveReviewDate = isCorrect && reviewDate && reviewDate > today ? reviewDate : today;
  const scheduled = state.textbook.reviews.find((r) => r.key === reviewKey);
  let reviews = scheduled
    ? applyReview(state.textbook.reviews, scheduled, isCorrect, effectiveReviewDate, undefined, printKey)
    : applyReview(
    state.textbook.reviews,
    {
      key: `tb:${problem.sourceId}`,
      sourceId: problem.sourceId,
      unitId: problem.unitId,
      label: problem.title,
    },
    isCorrect,
    effectiveReviewDate,
    undefined,
    printKey,
  );
  // 同じ型のドリルで間違えた予定は、教科書側で解き直せたら進める
  if (!scheduled && isCorrect && problem.drill && reviews.some((r) => r.key === `drill:${problem.drill}`)) {
    const entry = reviews.find((r) => r.key === `drill:${problem.drill}`)!;
    reviews = applyReview(reviews, entry, true, effectiveReviewDate);
  }
  return {
    ...next,
    textbook: {
      ...next.textbook,
      reviews,
      unitStats: bumpUnitStat(next.textbook.unitStats, problem.unitId, problem.level, isCorrect),
    },
  };
}

/** プリントの印刷済み時刻を記録する。ほかのプリントや採点結果は変えない */
export function markPrintPrinted(
  state: PersistedProgress,
  printId: string,
  now: Date = new Date(),
): PersistedProgress {
  if (!state.textbook.prints.some((p) => p.id === printId)) return state;
  const printedAt = now.toISOString();
  return {
    ...state,
    textbook: {
      ...state.textbook,
      prints: state.textbook.prints.map((p) => (p.id === printId ? { ...p, printedAt } : p)),
    },
  };
}

/** 印刷して解いた結果を入力する。入力済みの問題は二重に数えない */
export function recordPrintResults(
  state: PersistedProgress,
  printId: string,
  results: Record<string, boolean>,
  now: Date = new Date(),
): PersistedProgress {
  const record = state.textbook.prints.find((p) => p.id === printId);
  if (!record) return state;
  let next = state;
  const printLog = { ...state.printLog };
  const at = now.toISOString();
  const items = record.items.map((item) => {
    const result = results[item.id];
    if (item.result !== null || result === undefined) return item;
    const printKey = `${printId}|${item.id}`;
    next = recordTextbookAttempt(next, item.problem, result, now, item.reviewKey, printKey, record.date);
    const { unitId, level } = item.problem;
    printLog[printKey] = { unitId, level, correct: result, date: getLocalDateString(now), at };
    return { ...item, result, at };
  });
  const enteredOn = getLocalDateString(now);
  return {
    ...next,
    printLog: trimPrintLog(printLog),
    textbook: {
      ...next.textbook,
      prints: next.textbook.prints.map((p) =>
        p.id === printId ? { ...p, items, enteredOn } : p,
      ),
    },
  };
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
  const solvedPatterns = state.solvedPatterns.includes(patternKey)
    ? state.solvedPatterns
    : [...state.solvedPatterns, patternKey];
  const nextPatternMisses = { ...state.patternMisses };
  let nextReviewQueue = [...state.reviewQueue];
  const removed: ReviewQueueItem[] = [];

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
      removed.push(...nextReviewQueue.splice(idxSig, 1));
    } else {
      const idxPat = nextReviewQueue.findIndex(
        (i) => i.moduleId === problem.moduleId && i.patternId === problem.patternId,
      );
      if (idxPat >= 0) {
        removed.push(...nextReviewQueue.splice(idxPat, 1));
      }
    }
  }

  return {
    ...countAnswer(state, isCorrect, now),
    solvedPatterns,
    textbook: {
      ...state.textbook,
      resolved: trimResolved(state.textbook.resolved, removed, now),
      reviews: applyReview(
        state.textbook.reviews,
        {
          key: `drill:${patternKey}`,
          sourceId: patternKey,
          unitId: unitIdForDrill(patternKey),
          label: problem.patternLabel,
        },
        isCorrect,
        today,
      ),
    },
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

const percent = (correct: number, total: number) =>
  total > 0 ? `${Math.round((correct / total) * 100)}%(${correct}/${total})` : '-';

/** 教科書・プリントの状況。融合問題づくりの材料なので1単元1行に収める */
function appendTextbookSummary(lines: string[], state: PersistedProgress, today: string): void {
  const { unitStats, reviews, prints } = state.textbook;

  const studied = UNITS.filter((u) => unitStage(unitStats[u.id]) !== '未着手');
  if (studied.length > 0) {
    lines.push('--- 教科書（到達段階 / 練習 / 応用） ---');
    for (const unit of studied) {
      const s = unitStats[unit.id]!;
      lines.push(
        `・${unit.title}: ${unitStage(s)}まで / 練 ${percent(s.practiceCorrect, s.practiceAttempts)} / 応 ${percent(s.appliedCorrect, s.appliedAttempts)}`,
      );
    }
  }

  // 今日が対象日、今日作成、または今日結果を入れたプリント
  const todays = prints.filter((p) => p.date === today || p.createdOn === today || p.enteredOn === today);
  if (todays.length > 0) {
    lines.push('--- 今日のプリント ---');
    for (const p of todays.slice(0, 3)) {
      const marked = p.items.filter((i) => i.result !== null);
      const wrong = marked.filter((i) => i.result === false).map((i) => i.problem.title);
      const suffix = isAdvancePrint(p, today) ? '・先取り' : '';
      const unitTitle = UNITS.find((u) => u.id === p.unitId)?.title;
      const name = `${p.variant === 'weekday' ? '平日版' : '休日版'}(${p.date}${suffix})${unitTitle ? ` ${unitTitle}` : ''}`;
      lines.push(
        marked.length === 0
          ? `・${name}: 結果未入力`
          : `・${name}: ○${marked.length - wrong.length}/${marked.length}${wrong.length ? ` ×=${wrong.join('、')}` : ''}`,
      );
    }
  }

  const weak = Object.entries(unitStats)
    .map(([id, s]) => ({
      title: UNITS.find((u) => u.id === id)?.title,
      wrong: s.practiceAttempts + s.appliedAttempts - s.practiceCorrect - s.appliedCorrect,
    }))
    .filter((w) => w.title && w.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 3);
  if (weak.length > 0) {
    lines.push(`教科書の苦手: ${weak.map((w) => `${w.title}(誤答${w.wrong})`).join('、')}`);
  }

  const due = dueReviews(reviews, today);
  if (due.length > 0) {
    const names = [...new Set(due.map((r) => r.label))];
    const rest = names.length > 5 ? ` ほか${names.length - 5}` : '';
    lines.push(`復習期限(3日後・14日後): ${due.length}件 ${names.slice(0, 5).join('、')}${rest}`);
  }

  const done = UNITS.filter((u) => appliedDone(unitStats[u.id])).map((u) => u.title);
  if (done.length > 0) lines.push(`応用まで終えた単元(融合に使える): ${done.join('、')}`);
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

  appendTextbookSummary(lines, state, today);

  return lines.join('\n');
}
