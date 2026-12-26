import React, { useState } from 'react';
import { Check, Copy, Home, RotateCcw, Trophy } from 'lucide-react';
import type { DrillMode, PersistedProgress } from '../storage/progressStore';
import { buildProgressSummaryText, formatDurationMs } from '../storage/progressStore';
import type { SessionFinishPayload } from './DrillView';
import { MathText } from './MathText';
import { plainExponents } from '../engine/mathUtils';

interface ResultViewProps {
  result: SessionFinishPayload;
  isNewBest: boolean;
  progress: PersistedProgress;
  onRetry: () => void;
  onHome: () => void;
}

const MODE_LABELS: Record<DrillMode, string> = {
  sprint10: '10問スプリント',
  endless3m: '3分エンドレス',
  endless5m: '5分エンドレス',
  revenge: '苦手・復習リベンジ',
  custom: 'カスタム連続',
};

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  isNewBest,
  progress,
  onRetry,
  onHome,
}) => {
  const [copied, setCopied] = useState(false);

  const total = result.records.length;
  const correct = result.records.filter((r) => r.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const avgSec = total > 0 ? (result.totalElapsedMs / total / 1000).toFixed(1) : '0.0';
  const mistakes = result.records.filter((r) => !r.isCorrect);

  const handleCopySummary = async () => {
    const text = buildProgressSummaryText(progress, {
      modeLabel: MODE_LABELS[result.mode],
      answered: total,
      correct,
      elapsedMs: result.totalElapsedMs,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-surface)] text-[var(--ink)]">
      <header className="safe-top px-4 pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h1 className="text-[18px] font-bold">演習結果</h1>
        <span className="text-[13px] font-semibold text-[var(--ink-secondary)]">
          {MODE_LABELS[result.mode]}
        </span>
      </header>

      <main className="flex-1 px-4 py-4 space-y-4 pb-10">
        {/* Summary Panel */}
        <section className="rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border)] p-4 space-y-3">
          {isNewBest && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[var(--success-bg)] text-[var(--success)] text-[12px] font-bold">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>10問スプリント自己ベスト更新</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-[10px] bg-[var(--bg-subtle)] py-3 px-2">
              <div className="text-[11px] text-[var(--ink-muted)] font-semibold">正答</div>
              <div className="text-[20px] font-bold mt-0.5">
                {correct}/{total}
              </div>
              <div className="text-[12px] text-[var(--ink-secondary)]">{accuracy}%</div>
            </div>
            <div className="rounded-[10px] bg-[var(--bg-subtle)] py-3 px-2">
              <div className="text-[11px] text-[var(--ink-muted)] font-semibold">合計時間</div>
              <div className="text-[18px] font-bold mt-0.5">
                {formatDurationMs(result.totalElapsedMs)}
              </div>
            </div>
            <div className="rounded-[10px] bg-[var(--bg-subtle)] py-3 px-2">
              <div className="text-[11px] text-[var(--ink-muted)] font-semibold">平均</div>
              <div className="text-[20px] font-bold mt-0.5">{avgSec}秒</div>
              <div className="text-[12px] text-[var(--ink-secondary)]">1問あたり</div>
            </div>
          </div>
        </section>

        {/* Mistakes Review List */}
        {mistakes.length > 0 && (
          <section aria-labelledby="mistakes-heading" className="space-y-2">
            <h2 id="mistakes-heading" className="text-[14px] font-bold">
              今回の誤答（復習キューへ登録済み）
            </h2>
            <div className="space-y-2">
              {mistakes.map((item, idx) => (
                <div
                  key={`${item.problem.signature}-${idx}`}
                  className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 space-y-1.5"
                >
                  <div className="text-[12px] font-semibold text-[var(--ink-muted)]">
                    {item.problem.patternLabel}
                  </div>
                  <div className="text-[14px] leading-relaxed">
                    <MathText text={item.problem.prompt} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] pt-1 border-t border-[var(--border-subtle)]">
                    <span className="text-[var(--danger)]">解答: {item.userAnswer}</span>
                    <span className="font-bold text-[var(--success)]">
                      正解: <MathText text={item.problem.answerDisplay} />
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--ink-secondary)]">
                    {plainExponents(item.problem.technique)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Action Buttons */}
        <section className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopySummary}
            className="w-full min-h-[48px] rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--ink)] font-semibold text-[15px] flex items-center justify-center gap-2"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--success)]" aria-hidden="true" />
                <span>進捗サマリーをコピーしました</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>進捗サマリーをコピー</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRetry}
            className="w-full min-h-[48px] rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-[15px] flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>もう一度練習する</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className="w-full min-h-[48px] rounded-[10px] bg-[var(--bg-subtle)] text-[var(--ink)] font-semibold text-[15px] flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>ホームへ戻る</span>
          </button>
        </section>
      </main>
    </div>
  );
};
