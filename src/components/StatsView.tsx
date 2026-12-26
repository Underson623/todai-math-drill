import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, RotateCcw, Trash2 } from 'lucide-react';
import { DRILL_MODULES, getModuleById } from '../engine/modules';
import type { MasteryRank, PersistedProgress } from '../storage/progressStore';
import {
  buildProgressSummaryText,
  formatDurationMs,
  getMasteryRank,
} from '../storage/progressStore';
import { UNITS } from '../textbook/registry';
import { unitStage } from '../textbook/state';
import { secondaryButton } from './textbook/shared';

interface StatsViewProps {
  progress: PersistedProgress;
  onBack: () => void;
  onStartRevenge: () => void;
  onResetAll: () => void;
  onExport: () => void;
  onImport: (text: string) => { ok: boolean; message: string };
}

const RANK_BADGE: Record<MasteryRank, string> = {
  未着手: 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]',
  練習中: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  定着: 'bg-[var(--success-bg)] text-[var(--success)]',
  瞬殺: 'bg-[var(--success)] text-[var(--on-accent)]',
};

export const StatsView: React.FC<StatsViewProps> = ({
  progress,
  onBack,
  onStartRevenge,
  onResetAll,
  onExport,
  onImport,
}) => {
  const [importResult, setImportResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const overallAcc =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const topMisses = Object.values(progress.patternMisses)
    .filter((m) => m.misses > 0)
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 5);

  const handleCopy = async () => {
    const text = buildProgressSummaryText(progress);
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
      <header className="sticky top-0 z-20 safe-top bg-[var(--bg-surface)]/95 backdrop-blur-xs border-b border-[var(--border-subtle)] px-3 pb-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          aria-label="ホームへ戻る"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="text-[17px] font-bold">学習統計</h1>
        <div className="w-[44px]" aria-hidden="true" />
      </header>

      <main className="flex-1 px-4 py-4 space-y-5 pb-10">
        {/* Top Metrics */}
        <section className="grid grid-cols-2 gap-2.5 tabular-nums">
          <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3.5">
            <div className="text-[12px] text-[var(--ink-muted)]">本日の解答数</div>
            <div className="text-[22px] font-bold mt-1">{progress.todayAnswered}問</div>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3.5">
            <div className="text-[12px] text-[var(--ink-muted)]">累計解答 / 正答率</div>
            <div className="text-[22px] font-bold mt-1">
              {progress.totalAnswered}問
              <span className="text-[14px] font-semibold text-[var(--ink-secondary)] ml-1.5">
                {overallAcc}%
              </span>
            </div>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3.5">
            <div className="text-[12px] text-[var(--ink-muted)]">連続学習日数</div>
            <div className="text-[22px] font-bold mt-1">{progress.streakDays}日</div>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3.5">
            <div className="text-[12px] text-[var(--ink-muted)]">10問ベストタイム</div>
            <div className="text-[20px] font-bold mt-1">
              {progress.bestSprint10Ms !== null
                ? formatDurationMs(progress.bestSprint10Ms)
                : '未記録'}
            </div>
          </div>
        </section>

        {/* Copy Summary Action */}
        <button
          type="button"
          onClick={handleCopy}
          className="w-full min-h-[48px] rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-[15px] flex items-center justify-center gap-2"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>進捗サマリーをコピーしました</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>進捗サマリーをコピー（Slack共有用）</span>
            </>
          )}
        </button>

        {/* Module Breakdown */}
        <section aria-labelledby="module-stats-heading" className="space-y-2.5">
          <h2 id="module-stats-heading" className="text-[15px] font-bold">
            単元別習熟度
          </h2>
          <div className="rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            {DRILL_MODULES.map((mod) => {
              const s = progress.moduleStats[mod.id];
              const rank = getMasteryRank(s);
              const acc = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : null;
              const avgSec =
                s.attempts > 0 ? (s.totalTimeMs / s.attempts / 1000).toFixed(1) : null;
              return (
                <div
                  key={mod.id}
                  className="px-3.5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold truncate">{mod.title}</div>
                    <div className="text-[12px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                      {s.attempts > 0
                        ? `${s.correct}/${s.attempts}問正解・平均 ${avgSec}秒`
                        : 'まだ解答記録がありません'}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 tabular-nums">
                    {acc !== null && (
                      <span className="text-[14px] font-bold">{acc}%</span>
                    )}
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-[6px] ${RANK_BADGE[rank]}`}
                    >
                      {rank}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            ランク基準: 練習中（1問以上） / 定着（5問以上かつ80%以上） / 瞬殺（10問以上・90%以上・平均8秒以内）
          </p>
        </section>

        {/* Weak Patterns */}
        <section aria-labelledby="weak-heading" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 id="weak-heading" className="text-[15px] font-bold">
              要復習パターン（キュー {progress.reviewQueue.length}件）
            </h2>
          </div>

          {topMisses.length === 0 ? (
            <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-4 text-[13px] text-[var(--ink-muted)]">
              誤答記録はありません。演習で間違えた問題が自動で登録されます。
            </div>
          ) : (
            <div className="space-y-2">
              <div className="rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                {topMisses.map((item) => (
                  <div
                    key={item.key}
                    className="px-3.5 py-2.5 flex items-center justify-between text-[13px]"
                  >
                    <div>
                      <span className="font-semibold">
                        {getModuleById(item.moduleId).shortTitle}
                      </span>
                      <span className="text-[var(--ink-muted)] mx-1.5">/</span>
                      <span>{item.patternLabel}</span>
                    </div>
                    <span className="tabular-nums font-semibold text-[var(--danger)]">
                      誤答 {item.misses}回
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={onStartRevenge}
                className="w-full min-h-[46px] rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--accent)] font-semibold text-[14px] flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>苦手・復習リベンジを開始</span>
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="textbook-heading" className="space-y-2.5">
          <h2 id="textbook-heading" className="text-[15px] font-bold">
            教科書の進み具合
          </h2>
          <div className="rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            {UNITS.map((u) => {
              const s = progress.textbook.unitStats[u.id];
              const attempts = (s?.practiceAttempts ?? 0) + (s?.appliedAttempts ?? 0);
              const correct = (s?.practiceCorrect ?? 0) + (s?.appliedCorrect ?? 0);
              return (
                <div key={u.id} className="px-3.5 py-2 flex justify-between gap-2 text-[13px]">
                  <span>{u.title}</span>
                  <span className="shrink-0 tabular-nums text-[var(--ink-secondary)]">
                    {unitStage(s)}
                    {attempts > 0 ? `・${correct}/${attempts}問正解` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="sync-heading" className="space-y-2.5">
          <h2 id="sync-heading" className="text-[15px] font-bold">
            別の端末へ記録を移す
          </h2>
          <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">
            記録はこの端末の中だけに保存されます。ファイルに書き出して別の端末で読み込むと、両方の記録を合わせます（上書きや削除はしません。同じファイルを何度読んでも二重に数えません）。
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={secondaryButton} onClick={onExport}>
              ファイルに書き出す
            </button>
            <label className={`${secondaryButton} cursor-pointer focus-within:outline-3 focus-within:outline-[var(--accent)]`}>
              読み込んで統合
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) setImportResult(onImport(await file.text()));
                }}
              />
            </label>
          </div>
          {importResult && (
            <p
              role="status"
              className={`text-[13px] font-semibold ${importResult.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}
            >
              {importResult.message}
            </p>
          )}
        </section>

        {/* Reset Data */}
        <section className="pt-2 border-t border-[var(--border-subtle)]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-3 rounded-[8px] text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--danger)] flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>学習記録を初期化</span>
            </button>
          ) : (
            <div className="rounded-[10px] bg-[var(--danger-bg)] border border-[var(--danger-border)] p-3 space-y-2">
              <p className="text-[13px] font-semibold text-[var(--danger)]">
                すべての解答履歴・ベストタイム・復習キューを削除しますか？
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="flex-1 min-h-[44px] rounded-[8px] bg-[var(--danger)] text-white text-[13px] font-semibold"
                >
                  削除する
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[44px] rounded-[8px] bg-[var(--bg-elevated)] text-[var(--ink)] text-[13px] font-semibold border border-[var(--border)]"
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
