import React from 'react';
import { Printer } from 'lucide-react';
import type { PersistedProgress } from '../../storage/progressStore';
import { getLocalDateString } from '../../storage/progressStore';
import { UNITS } from '../../textbook/registry';
import { dueReviews, unitRank, unitStage } from '../../textbook/state';
import type { ReviewEntry, UnitRank } from '../../textbook/state';
import { drillLabel } from './UnitView';
import { Card, primaryButton, secondaryButton } from './shared';

const RANK_STYLE: Record<UnitRank, string> = {
  未着手: 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]',
  学習中: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  定着: 'bg-[var(--success-bg)] text-[var(--success)]',
};

interface Props {
  progress: PersistedProgress;
  onOpenUnit: (unitId: string) => void;
  onOpenPrint: () => void;
  onReview: (entry: ReviewEntry) => void;
}

export const TextbookHome: React.FC<Props> = ({ progress, onOpenUnit, onOpenPrint, onReview }) => {
  const { textbook } = progress;
  const due = dueReviews(textbook.reviews, getLocalDateString());

  return (
    <main className="flex-1 px-4 pt-3 pb-8 space-y-4">
      <Card className="space-y-2">
        <h2 className="text-[16px] font-bold">今日のプリント</h2>
        <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
          現在の単元・苦手・復習期限から自動で組まれます。今日分に加えて翌日以降の先取りも作成でき、A4で印刷して○×を入力します。
        </p>
        <button type="button" className={`w-full ${primaryButton}`} onClick={onOpenPrint}>
          <Printer className="w-4 h-4" aria-hidden="true" />
          プリントを開く
        </button>
      </Card>

      {due.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-[15px] font-bold">今日が期限の復習（{due.length}件）</h2>
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {due.slice(0, 8).map((r) => (
              <button
                key={r.key}
                type="button"
                className={`${secondaryButton} !justify-between text-left`}
                onClick={() => onReview(r)}
              >
                <span>{r.key.startsWith('drill:') ? drillLabel(r.sourceId) : r.label}</span>
                <span className="shrink-0 text-[12px]">解き直す</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {(['phase0', 'phase1'] as const).map((phase) => (
        <section key={phase} className="space-y-2">
          <h2 className="text-[15px] font-bold">
            {phase === 'phase0' ? 'Phase 0（中学範囲）' : 'Phase 1（高校の入口）'}
          </h2>
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
            {UNITS.filter((u) => u.phase === phase).map((u) => {
              const stat = textbook.unitStats[u.id];
              const rank = unitRank(stat);
              const attempts = (stat?.practiceAttempts ?? 0) + (stat?.appliedAttempts ?? 0);
              const correct = (stat?.practiceCorrect ?? 0) + (stat?.appliedCorrect ?? 0);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onOpenUnit(u.id)}
                  className={`min-h-[64px] px-3.5 py-2.5 rounded-[10px] border text-left flex items-center gap-3 bg-[var(--bg-elevated)] ${
                    textbook.currentUnitId === u.id ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">
                      {u.title}
                      {textbook.currentUnitId === u.id && (
                        <span className="ml-2 text-[11px] text-[var(--accent)]">現在の単元</span>
                      )}
                    </span>
                    <span className="block text-[12px] text-[var(--ink-muted)] truncate">{u.summary}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className={`inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded-[5px] ${RANK_STYLE[rank]}`}>
                      {rank}
                    </span>
                    <span className="block text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {attempts > 0 ? `${unitStage(stat)} ${Math.round((correct / attempts) * 100)}%` : unitStage(stat)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
};
