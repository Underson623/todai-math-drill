import React, { useCallback, useEffect, useState } from 'react';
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

type AppView = 'home' | 'drill' | 'result' | 'stats';

interface ActiveDrillConfig {
  mode: DrillMode;
  moduleIds: ModuleId[];
  sessionKey: number;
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

  const launchDrill = useCallback((mode: DrillMode, moduleIds: ModuleId[]) => {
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
        (progress.bestSprint10Ms === null || payload.totalElapsedMs < progress.bestSprint10Ms);

      if (payload.completedSprint10 && payload.records.length === 10) {
        setProgress((prev) => recordSprint10Best(prev, payload.totalElapsedMs));
      }
      setLastResult({ payload, isNewBest });
      setView('result');
    },
    [progress.bestSprint10Ms],
  );

  const handleRetry = useCallback(() => {
    if (!activeDrill) {
      setView('home');
      return;
    }
    launchDrill(activeDrill.mode, activeDrill.moduleIds);
  }, [activeDrill, launchDrill]);

  const handleResetAll = useCallback(() => {
    setProgress((prev) => createInitialProgress(prev.theme));
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg-surface)] flex justify-center">
      <div className="w-full max-w-[430px] min-h-[100dvh] sm:border-x sm:border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {view === 'home' && (
          <HomeView
            progress={progress}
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
            progress={progress}
            onRecordAttempt={handleRecordAttempt}
            onToggleTheme={handleToggleTheme}
            onToggleAutoAdvance={handleToggleAutoAdvance}
            onFinish={handleFinishDrill}
            onExit={() => setView('home')}
          />
        )}

        {view === 'result' && lastResult && (
          <ResultView
            result={lastResult.payload}
            isNewBest={lastResult.isNewBest}
            progress={progress}
            onRetry={handleRetry}
            onHome={() => setView('home')}
          />
        )}

        {view === 'stats' && (
          <StatsView
            progress={progress}
            onBack={() => setView('home')}
            onStartRevenge={() => launchDrill('revenge', [...ALL_MODULE_IDS])}
            onResetAll={handleResetAll}
          />
        )}
      </div>
    </div>
  );
};

export default App;
