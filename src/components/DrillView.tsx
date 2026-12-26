import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Moon,
  PenTool,
  Sun,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ModuleId, Problem } from '../engine/types';
import { formatDifficultyStars, plainExponents } from '../engine/mathUtils';
import { generateNextProblem, getModuleById } from '../engine/modules';
import type { ReviewTarget } from '../engine/modules';
import { gradeAnswer } from '../engine/grader';
import type { GradeResult } from '../engine/grader';
import type { DrillMode, PersistedProgress } from '../storage/progressStore';
import { formatTimerClock, getLocalDateString } from '../storage/progressStore';
import { dueReviews } from '../textbook/state';
import { MathText, renderRawMathPreview } from './MathText';
import { MathKeypad } from './MathKeypad';
import { ScratchpadDrawer } from './ScratchpadDrawer';

export interface SessionRecord {
  problem: Problem;
  userAnswer: string;
  isCorrect: boolean;
  elapsedMs: number;
}

export interface SessionFinishPayload {
  mode: DrillMode;
  records: SessionRecord[];
  totalElapsedMs: number;
  completedSprint10: boolean;
}

interface DrillViewProps {
  mode: DrillMode;
  moduleIds: ModuleId[];
  progress: PersistedProgress;
  onRecordAttempt: (problem: Problem, isCorrect: boolean, elapsedMs: number) => void;
  onToggleTheme: () => void;
  onToggleAutoAdvance: () => void;
  onFinish: (payload: SessionFinishPayload) => void;
  onExit: () => void;
  /** 指定したパターンだけを出題する（教科書の単元から飛んだとき） */
  patternKeys?: string[];
}

const TIMED_LIMIT_MS: Partial<Record<DrillMode, number>> = {
  endless3m: 3 * 60 * 1000,
  endless5m: 5 * 60 * 1000,
};

function hasCompleteTwoRootInFirstSlot(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return /^(?:±|\+-|-\+|∓).+/.test(trimmed) || /[,，、].+/.test(trimmed);
}

function getModeLabel(mode: DrillMode): string {
  switch (mode) {
    case 'sprint10':
      return '10問スプリント';
    case 'endless3m':
      return '3分エンドレス';
    case 'endless5m':
      return '5分エンドレス';
    case 'revenge':
      return '復習リベンジ';
    case 'custom':
      return 'カスタム連続';
  }
}

export const DrillView: React.FC<DrillViewProps> = ({
  mode,
  moduleIds,
  progress,
  onRecordAttempt,
  onToggleTheme,
  onToggleAutoAdvance,
  onFinish,
  onExit,
  patternKeys,
}) => {
  const buildGeneratorArgs = useCallback(
    (recentSigs: string[]) => {
      if (mode !== 'revenge') {
        return { moduleIds, recentSignatures: recentSigs, patternKeys };
      }
      const reviewTargets: ReviewTarget[] = [];
      const counts = new Map<string, ReviewTarget>();
      for (const item of progress.reviewQueue) {
        const key = `${item.moduleId}:${item.patternId}`;
        const prev = counts.get(key);
        counts.set(key, {
          moduleId: item.moduleId,
          patternId: item.patternId,
          weight: (prev?.weight ?? 0) + 4,
        });
      }
      for (const miss of Object.values(progress.patternMisses)) {
        const key = `${miss.moduleId}:${miss.patternId}`;
        const prev = counts.get(key);
        counts.set(key, {
          moduleId: miss.moduleId,
          patternId: miss.patternId,
          weight: (prev?.weight ?? 0) + Math.min(miss.misses, 5),
        });
      }
      for (const due of dueReviews(progress.textbook.reviews, getLocalDateString())) {
        if (!due.key.startsWith('drill:')) continue;
        const prev = counts.get(due.sourceId);
        if (prev) counts.set(due.sourceId, { ...prev, weight: (prev.weight ?? 0) + 4 });
      }
      reviewTargets.push(...counts.values());

      const moduleWeights: Partial<Record<ModuleId, number>> = {};
      for (const id of moduleIds) {
        const s = progress.moduleStats[id];
        if (s.attempts === 0) {
          moduleWeights[id] = 1;
        } else {
          const acc = s.correct / s.attempts;
          moduleWeights[id] = Math.max(0.5, 3 - acc * 2);
        }
      }

      return {
        moduleIds,
        recentSignatures: recentSigs,
        reviewTargets,
        moduleWeights,
      };
    },
    [mode, moduleIds, patternKeys, progress.moduleStats, progress.patternMisses, progress.reviewQueue, progress.textbook.reviews],
  );

  const [problem, setProblem] = useState<Problem>(() =>
    generateNextProblem(buildGeneratorArgs([])),
  );
  const recentRef = useRef<string[]>([problem.signature]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [slots, setSlots] = useState<[string, string]>(['', '']);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [scratchOpen, setScratchOpen] = useState(false);

  const recordsRef = useRef<SessionRecord[]>([]);
  const sessionStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const hasTwoSlots = Boolean(problem.slotLabels);
  const isSingleSlotTwoRoots =
    hasTwoSlots &&
    problem.expected.kind === 'two-roots' &&
    slots[1].trim().length === 0 &&
    hasCompleteTwoRootInFirstSlot(slots[0]);
  const timeLimitMs = TIMED_LIMIT_MS[mode];

  const finishSession = useCallback(
    (completedSprint10 = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
      onFinish({
        mode,
        records: recordsRef.current,
        totalElapsedMs: Date.now() - sessionStartRef.current,
        completedSprint10,
      });
    },
    [mode, onFinish],
  );

  // Live timer
  useEffect(() => {
    const id = window.setInterval(() => {
      const nowElapsed = Date.now() - sessionStartRef.current;
      setElapsedMs(nowElapsed);
      if (timeLimitMs !== undefined && nowElapsed >= timeLimitMs) {
        finishSession(false);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [timeLimitMs, finishSession]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const loadNextProblem = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (mode === 'sprint10' && recordsRef.current.length >= 10) {
      finishSession(true);
      return;
    }
    const next = generateNextProblem(buildGeneratorArgs(recentRef.current));
    recentRef.current = [...recentRef.current.slice(-15), next.signature];
    setProblem(next);
    setQuestionIndex((i) => i + 1);
    setSlots(['', '']);
    setActiveSlot(0);
    setGrade(null);
    setScratchOpen(false);
    questionStartRef.current = Date.now();
  }, [mode, buildGeneratorArgs, finishSession]);

  const handleToken = useCallback(
    (token: string) => {
      if (grade?.status === 'correct' || grade?.status === 'incorrect') return;
      if (grade?.status === 'needs_simplification') {
        setGrade(null);
      }
      setSlots((prev) => {
        const next: [string, string] = [...prev];
        const curr = next[activeSlot];
        if (curr.length >= 24) return prev;
        next[activeSlot] = curr + token;
        return next;
      });
    },
    [activeSlot, grade],
  );

  const handleBackspace = useCallback(() => {
    if (grade?.status === 'correct' || grade?.status === 'incorrect') return;
    if (grade?.status === 'needs_simplification') {
      setGrade(null);
    }
    setSlots((prev) => {
      const next: [string, string] = [...prev];
      if (next[activeSlot].length > 0) {
        next[activeSlot] = next[activeSlot].slice(0, -1);
      } else if (hasTwoSlots && activeSlot === 1) {
        setActiveSlot(0);
      }
      return next;
    });
  }, [activeSlot, grade, hasTwoSlots]);

  const handleClear = useCallback(() => {
    if (grade?.status === 'correct' || grade?.status === 'incorrect') return;
    setGrade(null);
    setSlots((prev) => {
      const next: [string, string] = [...prev];
      next[activeSlot] = '';
      return next;
    });
  }, [activeSlot, grade]);

  const handleSwitchSlot = useCallback(() => {
    if (!hasTwoSlots) return;
    setActiveSlot((prev) => (prev === 0 ? 1 : 0));
  }, [hasTwoSlots]);

  const handleSubmit = useCallback(() => {
    if (grade?.status === 'correct' || grade?.status === 'incorrect') {
      loadNextProblem();
      return;
    }

    // If 2 slots and second slot is empty while user is in slot 0, advance focus to slot 1 smoothly
    if (
      hasTwoSlots &&
      !isSingleSlotTwoRoots &&
      activeSlot === 0 &&
      slots[0].trim().length > 0 &&
      slots[1].trim().length === 0
    ) {
      setActiveSlot(1);
      return;
    }

    const inputs = hasTwoSlots ? [slots[0], slots[1]] : [slots[0]];
    const result = gradeAnswer(problem.expected, inputs);
    setGrade(result);

    if (result.status === 'needs_simplification') {
      return;
    }

    const qElapsed = Date.now() - questionStartRef.current;
    const isCorrect = result.status === 'correct';
    const userDisplay =
      hasTwoSlots && !isSingleSlotTwoRoots
        ? `${slots[0]} ${problem.slotSeparator ?? ','} ${slots[1]}`
        : slots[0];

    recordsRef.current = [
      ...recordsRef.current,
      { problem, userAnswer: userDisplay, isCorrect, elapsedMs: qElapsed },
    ];
    onRecordAttempt(problem, isCorrect, qElapsed);

    if (isCorrect && progress.autoAdvance) {
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        loadNextProblem();
      }, 360);
    }
  }, [
    grade,
    hasTwoSlots,
    isSingleSlotTwoRoots,
    activeSlot,
    slots,
    problem,
    onRecordAttempt,
    progress.autoAdvance,
    loadNextProblem,
  ]);

  // Physical keyboard support for desktop/tablet without invoking mobile OS keyboard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (scratchOpen) setScratchOpen(false);
        else handleClear();
      } else if (e.key === 'Tab' && hasTwoSlots) {
        e.preventDefault();
        handleSwitchSlot();
      } else if (/^[0-9+\-/,()xy±]$/.test(e.key)) {
        e.preventDefault();
        handleToken(e.key);
      } else if (e.key === '^') {
        e.preventDefault();
        handleToken('²');
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleToken('±');
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleToken('√');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit, handleBackspace, handleClear, handleSwitchSlot, handleToken, hasTwoSlots, scratchOpen]);

  const modTitle = useMemo(() => getModuleById(problem.moduleId).shortTitle, [problem.moduleId]);

  const timerText =
    timeLimitMs !== undefined
      ? formatTimerClock(Math.max(0, timeLimitMs - elapsedMs))
      : formatTimerClock(elapsedMs);

  const counterText =
    mode === 'sprint10' ? `${Math.min(questionIndex + 1, 10)} / 10` : `${recordsRef.current.length + 1}問目`;

  const canSubmit =
    grade?.status === 'correct' ||
    grade?.status === 'incorrect' ||
    (hasTwoSlots
      ? slots[0].trim().length > 0 &&
        (activeSlot === 0 || slots[1].trim().length > 0 || isSingleSlotTwoRoots)
      : slots[0].trim().length > 0);

  const submitLabel =
    grade?.status === 'correct' || grade?.status === 'incorrect'
      ? mode === 'sprint10' && recordsRef.current.length >= 10
        ? '結果を見る'
        : '次の問題へ'
      : hasTwoSlots && !isSingleSlotTwoRoots && activeSlot === 0 && slots[1].trim().length === 0
        ? '次の欄へ'
        : '決定';

  const isLongPrompt = problem.prompt.length > 48;

  return (
    <div className="relative h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col bg-[var(--bg-surface)] text-[var(--ink)]">
      {/* Top Bar */}
      <header className="shrink-0 safe-top px-2.5 pb-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={recordsRef.current.length > 0 ? () => finishSession(false) : onExit}
          className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          aria-label={recordsRef.current.length > 0 ? '終了して結果を見る' : 'ホームへ戻る'}
        >
          {recordsRef.current.length > 0 && mode !== 'sprint10' ? (
            <Flag className="w-5 h-5" aria-hidden="true" />
          ) : (
            <X className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[13px] font-semibold tabular-nums">
          <span>{counterText}</span>
          <span className="text-[var(--border)]" aria-hidden="true">|</span>
          <span
            className={
              timeLimitMs !== undefined && timeLimitMs - elapsedMs <= 20_000
                ? 'text-[var(--danger)]'
                : 'text-[var(--ink-secondary)]'
            }
          >
            {timerText}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            aria-pressed={progress.autoAdvance}
            title={progress.autoAdvance ? '自動送り ON' : '自動送り OFF'}
            aria-label={progress.autoAdvance ? '正解時の自動送りをOFFにする' : '正解時の自動送りをONにする'}
            className={`min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center transition-colors ${
              progress.autoAdvance
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Zap className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setScratchOpen((o) => !o)}
            aria-pressed={scratchOpen}
            aria-label={scratchOpen ? '指書きメモを閉じる' : '指書きメモを開く'}
            className={`min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center transition-colors ${
              scratchOpen
                ? 'text-[var(--on-accent)] bg-[var(--accent)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <PenTool className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={progress.theme === 'dark' ? 'ライトモードへ切替' : 'ダークモードへ切替'}
            className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            {progress.theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Problem + Answer Stage (flex-1, never scrolls vertically) */}
      <main className="flex-1 min-h-0 flex flex-col justify-between px-3 pt-2 pb-1.5 overflow-hidden">
        {/* Metadata Row */}
        <div className="shrink-0 flex items-center justify-between gap-2 text-[12px] text-[var(--ink-secondary)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="shrink-0 font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--bg-subtle)] text-[var(--ink)]">
              {modTitle}
            </span>
            <span className="truncate">{problem.patternLabel}</span>
          </div>
          <span
            className="shrink-0 tracking-tight text-[var(--accent)] font-medium"
            aria-label={`難易度 ${problem.difficulty} / 5`}
          >
            {formatDifficultyStars(problem.difficulty)}
          </span>
        </div>

        {/* Problem Statement Card */}
        <div className="flex-1 min-h-0 my-1.5 rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-3 flex flex-col items-center justify-center overflow-hidden">
          <div
            className={`font-medium leading-relaxed text-[var(--ink)] ${
              isLongPrompt
                ? 'text-[16px] text-left w-full max-w-[32ch]'
                : 'text-[24px] text-center'
            }`}
          >
            <MathText text={problem.prompt} />
          </div>
        </div>

        {/* Answer Input Slots + Inline Feedback */}
        <div className="shrink-0 space-y-1.5">
          {hasTwoSlots && problem.slotLabels ? (
            <div className="flex items-center gap-2">
              {[0, 1].map((idx) => {
                const slotIdx = idx as 0 | 1;
                const isActive = activeSlot === slotIdx && grade?.status !== 'correct' && grade?.status !== 'incorrect';
                const val = slots[slotIdx];
                return (
                  <React.Fragment key={slotIdx}>
                    {slotIdx === 1 && problem.slotSeparator && (
                      <span className="shrink-0 text-[15px] font-semibold text-[var(--ink-secondary)]">
                        {problem.slotSeparator}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveSlot(slotIdx)}
                      aria-label={`${problem.slotLabels![slotIdx]} 入力欄`}
                      className={`flex-1 min-h-[50px] px-3 rounded-[10px] border-2 bg-[var(--bg-elevated)] flex flex-col justify-center items-center transition-colors ${
                        isActive
                          ? 'border-[var(--accent)]'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      <span className="text-[11px] font-semibold text-[var(--ink-muted)] leading-none mb-0.5">
                        {problem.slotLabels![slotIdx]}
                      </span>
                      <span className="text-[20px] font-bold leading-tight min-h-[24px] flex items-center">
                        {val ? (
                          renderRawMathPreview(val)
                        ) : (
                          <span className="text-[var(--ink-muted)] font-normal text-[15px]">
                            入力
                          </span>
                        )}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div
              role="textbox"
              aria-readonly="true"
              aria-label="解答入力欄"
              className={`min-h-[50px] px-4 rounded-[10px] border-2 bg-[var(--bg-elevated)] flex items-center justify-between transition-colors ${
                grade?.status === 'correct'
                  ? 'border-[var(--success)]'
                  : grade?.status === 'incorrect'
                    ? 'border-[var(--danger)]'
                    : grade?.status === 'needs_simplification'
                      ? 'border-[var(--warning)]'
                      : 'border-[var(--accent)]'
              }`}
            >
              <span className="text-[12px] font-semibold text-[var(--ink-muted)]">
                解答
              </span>
              <span className="text-[22px] font-bold tabular-nums min-h-[28px] flex items-center">
                {slots[0] ? (
                  renderRawMathPreview(slots[0])
                ) : (
                  <span className="text-[var(--ink-muted)] font-normal text-[14px]">
                    {problem.inputHint ?? '下のテンキーで入力'}
                  </span>
                )}
              </span>
            </div>
          )}

          {/* Feedback Area */}
          {grade?.status === 'correct' && (
            <div
              role="status"
              className="px-3 py-1.5 rounded-[10px] bg-[var(--success-bg)] border border-[var(--success-border)] text-[var(--success)] flex items-center justify-between text-[13px] font-semibold"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>正解</span>
              </span>
              <span className="text-[12px] opacity-85">
                {progress.autoAdvance ? '自動で次へ進みます' : '決定で次へ'}
              </span>
            </div>
          )}

          {grade?.status === 'needs_simplification' && (
            <div
              role="alert"
              className="px-3 py-1.5 rounded-[10px] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning)] flex items-center gap-2 text-[12px] font-semibold leading-snug"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{grade.message}</span>
            </div>
          )}

          {grade?.status === 'incorrect' && (
            <div
              role="alert"
              className="px-3 py-2 rounded-[10px] bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--ink)] space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="flex items-center gap-1.5 font-bold text-[var(--danger)]">
                  <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>正解: <MathText text={problem.answerDisplay} /></span>
                </span>
                <span className="text-[11px] font-semibold text-[var(--danger)]">
                  復習キュー登録
                </span>
              </div>
              <p className="text-[12px] text-[var(--ink-secondary)] leading-snug line-clamp-3">
                {plainExponents(problem.technique)}
              </p>
            </div>
          )}

          {!grade && hasTwoSlots && problem.inputHint && (
            <p className="text-center text-[11px] text-[var(--ink-muted)] leading-none">
              {problem.inputHint}（{getModeLabel(mode)}）
            </p>
          )}
        </div>
      </main>

      <p className="hidden lg:block shrink-0 text-center text-[12px] text-[var(--ink-muted)] pb-1">
        キーボード：数字・- ・/（分数）／ r＝√ ／ p＝± ／ Enter＝決定・次へ ／ Tab＝欄の移動
      </p>

      {/* Bottom Fixed One-Handed Keypad */}
      <footer className="shrink-0 px-3 pb-2 safe-bottom bg-[var(--bg-surface)]">
        <MathKeypad
          mode={problem.keypadMode}
          hasTwoSlots={hasTwoSlots}
          expressionVars={problem.expressionVars}
          canSubmit={canSubmit}
          submitLabel={submitLabel}
          onToken={handleToken}
          onBackspace={handleBackspace}
          onClear={handleClear}
          onSwitchSlot={handleSwitchSlot}
          onSubmit={handleSubmit}
        />
      </footer>

      {/* Collapsible Finger Scratchpad */}
      <ScratchpadDrawer
        open={scratchOpen}
        theme={progress.theme}
        problemKey={`${questionIndex}-${problem.signature}`}
        onClose={() => setScratchOpen(false)}
      />
    </div>
  );
};
