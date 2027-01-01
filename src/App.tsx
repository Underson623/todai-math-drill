import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ModuleId, Problem } from './engine/types';
import { ALL_MODULE_IDS, PHASE0_PRIORITY_MODULE_IDS } from './engine/modules';
import type { DrillMode, PersistedProgress } from './storage/progressStore';
import {
  createInitialProgress,
  loadProgress,
  recordAttempt,
  recordSprint10Best,
  saveProgress,
} from './storage/progressStore';
import { HomeView } from './components/HomeView';
import { DrillView } from './components/DrillView';
import type { SessionFinishPayload } from './components/DrillView';
import { ResultView } from './components/ResultView';
import { StatsView } from './components/StatsView';
import { TextbookHome } from './components/textbook/TextbookHome';
import { UnitView } from './components/textbook/UnitView';
import type { UnitTab } from './components/textbook/UnitView';
import { Practice } from './components/textbook/Practice';
import { Header } from './components/textbook/shared';
import { buildExport, combineProgress, importData } from './storage/sync';
import { getLocalDateString, markPrintPrinted, recordPrintResults, recordTextbookAttempt } from './storage/progressStore';
import { PrintView } from './components/textbook/PrintView';
import { composePrint } from './textbook/print';
import type { Variant } from './textbook/print';
import { getUnit, problemFromSource } from './textbook/registry';
import { randomSeed } from './textbook/rng';
import { emptyUnitStat, MAX_PRINTS } from './textbook/state';
import type { ReviewEntry, TextbookState } from './textbook/state';
import type { TbProblem } from './textbook/types';

type AppView = 'home' | 'drill' | 'result' | 'stats' | 'unit' | 'review' | 'print';

interface ActiveDrillConfig {
  mode: DrillMode;
  moduleIds: ModuleId[];
  sessionKey: number;
  patternKeys?: string[];
  returnTo: 'home' | 'unit';
}

export const App: React.FC = () => {
  const [progress, setProgress] = useState<PersistedProgress>(() => loadProgress());
  const [view, setView] = useState<AppView>('home');
  const [selectedMode, setSelectedMode] = useState<DrillMode>('sprint10');
  const [selectedModules, setSelectedModules] = useState<ModuleId[]>(() => [
    ...PHASE0_PRIORITY_MODULE_IDS,
  ]);
  const [activeDrill, setActiveDrill] = useState<ActiveDrillConfig | null>(null);
  const [lastResult, setLastResult] = useState<{
    payload: SessionFinishPayload;
    isNewBest: boolean;
  } | null>(null);

  const [unitId, setUnitId] = useState<string | null>(null);
  const [unitTab, setUnitTab] = useState<UnitTab>('lesson');
  const [review, setReview] = useState<ReviewEntry | null>(null);
  // 画面表示は、読み込んだ他端末の集計を合わせた値にする
  const shown = useMemo(() => combineProgress(progress), [progress]);
  const unit = unitId ? getUnit(unitId) : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, unitId, unitTab]);

  useEffect(() => {
    saveProgress(progress);
    document.documentElement.dataset.theme = progress.theme;
  }, [progress]);

  const handleToggleTheme = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleToggleAutoAdvance = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      autoAdvance: !prev.autoAdvance,
    }));
  }, []);

  const handleToggleModule = useCallback((id: ModuleId) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const launchDrill = useCallback((
    mode: DrillMode,
    moduleIds: ModuleId[],
    patternKeys?: string[],
    returnTo: 'home' | 'unit' = 'home',
  ) => {
    const resolvedModules =
      mode === 'revenge'
        ? [...ALL_MODULE_IDS]
        : moduleIds.length > 0
          ? moduleIds
          : [...PHASE0_PRIORITY_MODULE_IDS];
    setActiveDrill({
      mode,
      moduleIds: resolvedModules,
      sessionKey: Date.now(),
      patternKeys,
      returnTo,
    });
    setView('drill');
  }, []);

  const handleStartRecommended = useCallback(() => {
    launchDrill('sprint10', [...PHASE0_PRIORITY_MODULE_IDS]);
  }, [launchDrill]);

  const handleStartSelected = useCallback(() => {
    launchDrill(selectedMode, selectedModules);
  }, [launchDrill, selectedMode, selectedModules]);

  const handleRecordAttempt = useCallback(
    (problem: Problem, isCorrect: boolean, elapsedMs: number) => {
      setProgress((prev) => recordAttempt(prev, problem, isCorrect, elapsedMs));
    },
    [],
  );

  const handleFinishDrill = useCallback(
    (payload: SessionFinishPayload) => {
      const isNewBest =
        payload.completedSprint10 &&
        payload.records.length === 10 &&
        (shown.bestSprint10Ms === null || payload.totalElapsedMs < shown.bestSprint10Ms);

      if (payload.completedSprint10 && payload.records.length === 10) {
        setProgress((prev) => recordSprint10Best(prev, payload.totalElapsedMs));
      }
      setLastResult({ payload, isNewBest });
      setView('result');
    },
    [shown.bestSprint10Ms],
  );

  const handleRetry = useCallback(() => {
    if (!activeDrill) {
      setView('home');
      return;
    }
    launchDrill(activeDrill.mode, activeDrill.moduleIds, activeDrill.patternKeys, activeDrill.returnTo);
  }, [activeDrill, launchDrill]);

  const handleResetAll = useCallback(() => {
    setProgress((prev) => createInitialProgress(prev.theme));
  }, []);

  const updateTextbook = useCallback((fn: (t: TextbookState) => TextbookState) => {
    setProgress((prev) => {
      const textbook = fn(prev.textbook);
      return textbook === prev.textbook ? prev : { ...prev, textbook };
    });
  }, []);

  const handleRecordTextbook = useCallback((problem: TbProblem, correct: boolean) => {
    setProgress((prev) => recordTextbookAttempt(prev, problem, correct));
  }, []);

  const handleLessonSeen = useCallback(() => {
    if (!unitId) return;
    updateTextbook((t) => {
      const stat = t.unitStats[unitId] ?? emptyUnitStat();
      return stat.lessonSeen
        ? t
        : { ...t, unitStats: { ...t.unitStats, [unitId]: { ...stat, lessonSeen: true } } };
    });
  }, [unitId, updateTextbook]);

  const handleExampleDone = useCallback(
    (index: number) => {
      if (!unitId) return;
      updateTextbook((t) => {
        const stat = t.unitStats[unitId] ?? emptyUnitStat();
        const done = [...new Set([...(stat.examplesDone ?? []), index])];
        return { ...t, unitStats: { ...t.unitStats, [unitId]: { ...stat, examplesDone: done } } };
      });
    },
    [unitId, updateTextbook],
  );

  const openDrill = useCallback(
    (drill: string, returnTo: 'home' | 'unit') => {
      launchDrill('custom', [drill.split(':')[0] as ModuleId], [drill], returnTo);
    },
    [launchDrill],
  );

  const handleReview = useCallback(
    (entry: ReviewEntry) => {
      if (entry.key.startsWith('drill:')) openDrill(entry.sourceId, 'home');
      else {
        setReview(entry);
        setView('review');
      }
    },
    [openDrill],
  );

  const reviewProblem = useCallback(
    () => problemFromSource(review!.sourceId, randomSeed())!,
    [review],
  );

  const handleExport = () => {
    const blob = new Blob([buildExport(progress)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `math-sprint-${getLocalDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImport = (text: string) => {
    const result = importData(progress, text);
    if (result.ok) setProgress(result.state);
    return { ok: result.ok, message: result.message };
  };

  const handleCreatePrint = (
    variant: Variant,
    date: string = getLocalDateString(),
    targetUnitId?: string,
  ) => {
    const today = getLocalDateString();
    const record = composePrint(shown, variant, date, randomSeed(), {
      createdOn: today,
      unitId: targetUnitId,
    });
    updateTextbook((t) => ({ ...t, prints: [record, ...t.prints].slice(0, MAX_PRINTS) }));
    return record.id;
  };

  // 紙のレイアウトは画面の列幅に収めない
  if (view === 'print') {
    return (
      <PrintView
        progress={shown}
        onBack={() => setView('home')}
        onCreate={handleCreatePrint}
        onSetCurrentUnit={(id) => updateTextbook((t) => ({ ...t, currentUnitId: id }))}
        onMarkPrinted={(id) => setProgress((prev) => markPrintPrinted(prev, id))}
        onResults={(id, results) => setProgress((prev) => recordPrintResults(prev, id, results))}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg-surface)] flex justify-center">
      <div className={`app-frame w-full ${view === 'drill' || view === 'result' ? 'max-w-[430px] lg:max-w-[560px]' : 'max-w-[430px] lg:max-w-[1100px]'} min-h-[100dvh] sm:border-x sm:border-[var(--border-subtle)] bg-[var(--bg-surface)]`}>
        {view === 'home' && (
          <HomeView
            progress={shown}
            onSelectTab={(tab) => updateTextbook((t) => ({ ...t, homeTab: tab }))}
            textbook={
              <TextbookHome
                progress={shown}
                onOpenUnit={(id) => {
                  setUnitId(id);
                  setUnitTab('lesson');
                  setView('unit');
                }}
                onOpenPrint={() => setView('print')}
                onReview={handleReview}
              />
            }
            selectedModules={selectedModules}
            selectedMode={selectedMode}
            onToggleTheme={handleToggleTheme}
            onOpenStats={() => setView('stats')}
            onSelectMode={setSelectedMode}
            onToggleModule={handleToggleModule}
            onSetModules={setSelectedModules}
            onStartRecommended={handleStartRecommended}
            onStartSelected={handleStartSelected}
          />
        )}

        {view === 'drill' && activeDrill && (
          <DrillView
            key={activeDrill.sessionKey}
            mode={activeDrill.mode}
            moduleIds={activeDrill.moduleIds}
            patternKeys={activeDrill.patternKeys}
            progress={shown}
            onRecordAttempt={handleRecordAttempt}
            onToggleTheme={handleToggleTheme}
            onToggleAutoAdvance={handleToggleAutoAdvance}
            onFinish={handleFinishDrill}
            onExit={() => setView(activeDrill.returnTo)}
          />
        )}

        {view === 'result' && lastResult && (
          <ResultView
            result={lastResult.payload}
            isNewBest={lastResult.isNewBest}
            progress={shown}
            onRetry={handleRetry}
            onHome={() => setView(activeDrill?.returnTo ?? 'home')}
          />
        )}

        {view === 'stats' && (
          <StatsView
            progress={shown}
            onExport={handleExport}
            onImport={handleImport}
            onBack={() => setView('home')}
            onStartRevenge={() => launchDrill('revenge', [...ALL_MODULE_IDS])}
            onResetAll={handleResetAll}
          />
        )}

        {view === 'unit' && unit && (
          <UnitView
            key={unit.id}
            unit={unit}
            stat={shown.textbook.unitStats[unit.id]}
            isCurrent={progress.textbook.currentUnitId === unit.id}
            tab={unitTab}
            onTab={setUnitTab}
            onBack={() => setView('home')}
            onSetCurrent={() => updateTextbook((t) => ({ ...t, currentUnitId: unit.id }))}
            onDrill={(drill) => openDrill(drill, 'unit')}
            onLessonSeen={handleLessonSeen}
            onExampleDone={handleExampleDone}
            onRecord={handleRecordTextbook}
          />
        )}

        {view === 'review' && review && problemFromSource(review.sourceId, 'probe') && (
          <div className="h-[100dvh] flex flex-col overflow-hidden text-[var(--ink)]">
            <Header title={`復習：${review.label}`} onBack={() => setView('home')} />
            <Practice key={review.key} nextProblem={reviewProblem} onRecord={handleRecordTextbook} />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
