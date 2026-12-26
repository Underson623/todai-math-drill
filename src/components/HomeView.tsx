import React from 'react';
import {
  BarChart3,
  Check,
  Clock,
  Flame,
  Infinity as InfinityIcon,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Timer,
} from 'lucide-react';
import type { ModuleId } from '../engine/types';
import {
  ALL_MODULE_IDS,
  DRILL_MODULES,
  PHASE0_PRIORITY_MODULE_IDS,
  PHASE1_ROADMAP,
} from '../engine/modules';
import type { DrillMode, MasteryRank, PersistedProgress } from '../storage/progressStore';
import { formatDurationMs, getLocalDateString, getMasteryRank } from '../storage/progressStore';
import { dueReviews } from '../textbook/state';

interface HomeViewProps {
  progress: PersistedProgress;
  selectedModules: ModuleId[];
  selectedMode: DrillMode;
  onToggleTheme: () => void;
  onOpenStats: () => void;
  onSelectMode: (mode: DrillMode) => void;
  onToggleModule: (id: ModuleId) => void;
  onSetModules: (ids: ModuleId[]) => void;
  onStartRecommended: () => void;
  onStartSelected: () => void;
  textbook: React.ReactNode;
  onSelectTab: (tab: 'drill' | 'textbook') => void;
}

const RANK_STYLE: Record<MasteryRank, string> = {
  未着手: 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]',
  練習中: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  定着: 'bg-[var(--success-bg)] text-[var(--success)]',
  瞬殺: 'bg-[var(--success)] text-[var(--on-accent)]',
};

const MODE_ITEMS: {
  id: DrillMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'sprint10', label: '10問スプリント', desc: 'タイム計測・自己ベスト', icon: Timer },
  { id: 'endless3m', label: '3分エンドレス', desc: '3分間で連続解答', icon: Clock },
  { id: 'endless5m', label: '5分エンドレス', desc: '5分間で集中反復', icon: Clock },
  { id: 'custom', label: 'カスタム連続', desc: '時間無制限で反復', icon: InfinityIcon },
  { id: 'revenge', label: '苦手・復習リベンジ', desc: '誤答と低正答率を優先', icon: RotateCcw },
];

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  selectedModules,
  selectedMode,
  onToggleTheme,
  onOpenStats,
  onSelectMode,
  onToggleModule,
  onSetModules,
  onStartRecommended,
  onStartSelected,
  textbook,
  onSelectTab,
}) => {
  const tab = progress.textbook.homeTab;
  const reviewCount =
    progress.reviewQueue.length +
    dueReviews(progress.textbook.reviews, getLocalDateString()).filter((r) => r.key.startsWith('tb:'))
      .length;
  const canStartSelected = selectedMode === 'revenge' || selectedModules.length > 0;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-surface)] text-[var(--ink)]">
      {/* Header */}
      <header className="sticky top-0 z-20 safe-top bg-[var(--bg-surface)]/95 backdrop-blur-xs border-b border-[var(--border-subtle)] px-4 pb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}icons/icon.svg`}
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 rounded-[7px]"
          />
          <h1 className="text-[18px] font-bold tracking-tight">Math Sprint</h1>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenStats}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-[10px] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            aria-label="統計画面を開く"
          >
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
            <span>統計</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            aria-label={progress.theme === 'dark' ? 'ライトモードへ切替' : 'ダークモードへ切替'}
          >
            {progress.theme === 'dark' ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <div className="px-4 pt-3 grid grid-cols-2 gap-1" role="tablist" aria-label="学習モード">
        {(['drill', 'textbook'] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => onSelectTab(id)}
            className={`min-h-[46px] rounded-[10px] text-[15px] font-bold ${
              tab === id
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            {id === 'drill' ? '計算ドリル' : '教科書'}
          </button>
        ))}
      </div>

      {tab === 'textbook' ? (
        textbook
      ) : (
      <>
      <main className="flex-1 px-4 pt-3 pb-28 space-y-5 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:items-start lg:content-start lg:space-y-0 lg:gap-y-5">
        {/* Compact daily strip */}
        <section
          aria-label="本日の学習状況"
          className="lg:col-span-2 flex items-center justify-between px-3.5 py-2.5 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[13px] tabular-nums"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[var(--ink-muted)]">本日</span>
            <span className="font-bold text-[15px]">{progress.todayAnswered}問</span>
          </div>
          <div className="h-3.5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span className="font-bold text-[15px]">{progress.streakDays}日連続</span>
          </div>
          <div className="h-3.5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span className="text-[var(--ink-muted)]">要復習</span>
            <span className="font-bold text-[15px]">{reviewCount}件</span>
          </div>
        </section>

        {/* Recommended Phase 0 Card */}
        <section
          aria-label="現在の進捗おすすめ"
          className="rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold leading-snug">
              現在の進捗おすすめ（Phase 0 重点補強）
            </h2>
            {progress.bestSprint10Ms !== null && (
              <span className="shrink-0 text-[12px] font-semibold tabular-nums px-2 py-0.5 rounded-[6px] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                最速 {formatDurationMs(progress.bestSprint10Ms)}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
            平方根・2次方程式・関数即答・連立と速さの重点4単元から10問スプリントを出題します。
          </p>
          <button
            type="button"
            onClick={onStartRecommended}
            className="w-full min-h-[48px] rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors duration-100 active:scale-[0.99]"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>重点10問をすぐ始める</span>
          </button>
        </section>

        {/* Mode Selection */}
        <section aria-labelledby="mode-heading" className="space-y-2.5">
          <h2 id="mode-heading" className="text-[15px] font-bold">
            練習モード
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {MODE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = selectedMode === item.id;
              const isFullRow = item.id === 'revenge';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMode(item.id)}
                  aria-pressed={active}
                  className={`min-h-[54px] px-3 py-2.5 rounded-[10px] border text-left transition-colors duration-100 flex items-start gap-2.5 ${
                    isFullRow ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--ink)]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold truncate">{item.label}</span>
                      {item.id === 'revenge' && reviewCount > 0 && (
                        <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-[6px] bg-[var(--danger-bg)] text-[var(--danger)]">
                          {reviewCount}問
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--ink-muted)] truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Unit Selection */}
        <section aria-labelledby="modules-heading" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="modules-heading" className="text-[15px] font-bold">
              Phase 0 単元（全{DRILL_MODULES.length}単元）
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetModules([...PHASE0_PRIORITY_MODULE_IDS])}
                className="min-h-[44px] px-2.5 rounded-[8px] text-[12px] font-semibold text-[var(--accent)] bg-[var(--accent-soft)]"
              >
                重点のみ
              </button>
              <button
                type="button"
                onClick={() => onSetModules([...ALL_MODULE_IDS])}
                className="min-h-[44px] px-2.5 rounded-[8px] text-[12px] font-semibold text-[var(--ink-secondary)] bg-[var(--bg-subtle)]"
              >
                全選択
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {DRILL_MODULES.map((mod) => {
              const checked = selectedModules.includes(mod.id);
              const stat = progress.moduleStats[mod.id];
              const rank = getMasteryRank(stat);
              const accText =
                stat.attempts > 0
                  ? `${Math.round((stat.correct / stat.attempts) * 100)}%`
                  : '--';

              return (
                <button
                  key={mod.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleModule(mod.id)}
                  className={`w-full min-h-[58px] px-3.5 py-2.5 rounded-[10px] border text-left flex items-center gap-3 transition-colors duration-100 ${
                    checked
                      ? 'bg-[var(--bg-elevated)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)]/55 border-[var(--border-subtle)]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-[6px] shrink-0 flex items-center justify-center border ${
                      checked
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--on-accent)]'
                        : 'border-[var(--border)] bg-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold truncate">{mod.title}</span>
                      {mod.priority && (
                        <span className="shrink-0 text-[11px] font-semibold px-1.5 py-0.5 rounded-[5px] bg-[var(--accent-soft)] text-[var(--accent)]">
                          重点
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--ink-muted)] truncate mt-0.5">
                      {mod.description}
                    </p>
                  </div>

                  <div className="shrink-0 text-right space-y-0.5">
                    <span
                      className={`inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded-[5px] ${RANK_STYLE[rank]}`}
                    >
                      {rank}
                    </span>
                    <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {accText}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Phase 1 Roadmap (subtle, non-distracting) */}
        <section
          aria-labelledby="roadmap-heading"
          className="rounded-[10px] bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] px-3.5 py-3 space-y-2"
        >
          <div className="flex items-center justify-between">
            <h2 id="roadmap-heading" className="text-[13px] font-semibold text-[var(--ink-secondary)]">
              Phase 1（高校基礎）順次追加予定
            </h2>
            <span className="text-[11px] text-[var(--ink-muted)]">拡張ロードマップ</span>
          </div>
          <ul className="space-y-1 text-[12px] text-[var(--ink-muted)]">
            {PHASE1_ROADMAP.map((item) => (
              <li key={item.id} className="flex gap-2">
                <span className="shrink-0 font-semibold text-[var(--ink-secondary)] w-11">
                  {item.subject}
                </span>
                <span>{item.topics}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* Bottom Sticky Launch Bar (Thumb Zone) */}
      <div className="fixed bottom-0 inset-x-0 z-20 flex justify-center pointer-events-none">
        <div className="w-full max-w-[430px] lg:max-w-[1100px] pointer-events-auto bg-[var(--bg-surface)]/95 backdrop-blur-xs border-t border-[var(--border-subtle)] px-4 pt-2.5 safe-bottom">
          <button
            type="button"
            disabled={!canStartSelected}
            onClick={onStartSelected}
            className="w-full min-h-[48px] rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-45 transition-colors duration-100"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>
              {selectedMode === 'revenge'
                ? '苦手・復習リベンジを開始'
                : selectedModules.length > 0
                  ? `選択した ${selectedModules.length} 単元で開始`
                  : '単元を1つ以上選択してください'}
            </span>
          </button>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
