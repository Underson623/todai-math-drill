import React, { useCallback, useEffect, useState } from 'react';
import { getModuleById } from '../../engine/modules';
import type { ModuleId } from '../../engine/types';
import { nextProblem } from '../../textbook/registry';
import { randomSeed } from '../../textbook/rng';
import { unitStage } from '../../textbook/state';
import type { UnitStat } from '../../textbook/state';
import type { TbProblem, UnitDef } from '../../textbook/types';
import { MathText } from '../MathText';
import { Practice } from './Practice';
import { Card, Difficulty, Figure, Header, TextLines, primaryButton, secondaryButton } from './shared';

export type UnitTab = 'lesson' | 'example' | 'practice' | 'applied';
const TABS: [UnitTab, string][] = [
  ['lesson', '公式'],
  ['example', '例題'],
  ['practice', '練習'],
  ['applied', '応用'],
];

interface Props {
  unit: UnitDef;
  stat: UnitStat | undefined;
  isCurrent: boolean;
  tab: UnitTab;
  onTab: (tab: UnitTab) => void;
  onBack: () => void;
  onSetCurrent: () => void;
  onDrill: (drill: string) => void;
  onLessonSeen: () => void;
  onExampleDone: (index: number) => void;
  onRecord: (problem: TbProblem, correct: boolean) => void;
}

export function drillLabel(drill: string): string {
  const [mod, pattern] = drill.split(':') as [ModuleId, string];
  const module = getModuleById(mod);
  const label = module.patterns.find((p) => p.id === pattern)?.label ?? pattern;
  return `${module.shortTitle}：${label}`;
}

const rate = (c: number, a: number) => (a ? `${c}/${a}` : '未解答');

export const UnitView: React.FC<Props> = (props) => {
  const { unit, stat, tab, onLessonSeen, onExampleDone } = props;
  const [opened, setOpened] = useState<number[]>([]);

  useEffect(() => {
    if (tab === 'lesson') onLessonSeen();
  }, [tab, onLessonSeen]);

  const make = useCallback(
    (recent: string[]) =>
      nextProblem(unit, tab === 'applied' ? 'applied' : 'practice', recent, randomSeed()),
    [unit, tab],
  );

  const openLine = (i: number) => {
    const count = (opened[i] ?? 0) + 1;
    const next = [...opened];
    next[i] = count;
    setOpened(next);
    if (count >= unit.examples[i]!.steps.length) onExampleDone(i);
  };

  const solving = tab === 'practice' || tab === 'applied';

  return (
    <div
      className={`tb-text flex flex-col text-[var(--ink)] ${solving ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'}`}
    >
      <Header title={unit.title} onBack={props.onBack} />
      <nav className="tb-nav shrink-0 grid grid-cols-4 gap-1 px-4 py-2" aria-label="単元の内容">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => props.onTab(id)}
            className={`min-h-[44px] rounded-[10px] text-[14px] font-semibold ${
              tab === id
                ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {solving ? (
        <Practice key={`${unit.id}-${tab}`} nextProblem={make} onRecord={props.onRecord} />
      ) : (
        <main className="flex-1 px-4 pb-8 space-y-3">
          {tab === 'lesson' && (
            <>
              <Card className="space-y-2 text-[13px]">
                <p>{unit.summary}</p>
                <p className="text-[var(--ink-secondary)] tabular-nums">
                  {[
                    `進み具合：${unitStage(stat)}`,
                    `練習 ${rate(stat?.practiceCorrect ?? 0, stat?.practiceAttempts ?? 0)}`,
                    `応用 ${rate(stat?.appliedCorrect ?? 0, stat?.appliedAttempts ?? 0)}`,
                  ].join('　')}
                </p>
                <button type="button" className={secondaryButton} onClick={props.onSetCurrent} disabled={props.isCurrent}>
                  {props.isCurrent ? '現在の単元（今日のプリントに使う）' : '現在の単元にする'}
                </button>
              </Card>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
                {unit.lessons.map((l, i) => (
                  <Card key={i} className="space-y-3 text-[14px]">
                    <h2 className="text-[16px] font-bold">{l.title}</h2>
                    <p className="rounded-[10px] bg-[var(--accent-soft)] px-3 py-2.5 text-[16px] leading-loose">
                      <MathText text={l.formula} />
                    </p>
                    <Figure svg={l.figure} />
                    <div>
                      <h3 className="font-semibold text-[var(--ink-secondary)]">なぜ成り立つか</h3>
                      <TextLines lines={l.why} />
                    </div>
                    <div className="rounded-[10px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2">
                      <span className="font-bold text-[var(--danger)]">NG　</span>
                      <MathText text={l.ng} />
                    </div>
                    <div className="rounded-[10px] border border-[var(--success-border)] bg-[var(--success-bg)] px-3 py-2">
                      <span className="font-bold text-[var(--success)]">OK　</span>
                      <MathText text={l.ok} />
                    </div>
                  </Card>
                ))}
              </div>
              <button type="button" className={`w-full ${primaryButton}`} onClick={() => props.onTab('example')}>
                例題へ
              </button>
            </>
          )}

          {tab === 'example' && (
            <>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
                {unit.examples.map((ex, i) => {
                  const count = opened[i] ?? 0;
                  return (
                    <Card key={i} className="space-y-3 text-[14px]">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h2 className="text-[16px] font-bold">
                          例題{i + 1}　{ex.title}
                        </h2>
                        <Difficulty level={ex.difficulty} />
                      </div>
                      <p className="text-[16px] leading-loose">
                        <MathText text={ex.prompt} />
                      </p>
                      <Figure svg={ex.figure} />
                      <TextLines lines={ex.steps.slice(0, count)} className="space-y-2" />
                      {count < ex.steps.length ? (
                        <button type="button" className={`w-full ${secondaryButton}`} onClick={() => openLine(i)}>
                          次の1行を開く（{count}/{ex.steps.length}）
                        </button>
                      ) : (
                        <p className="text-[12px] text-[var(--success)] font-semibold">最後まで開きました</p>
                      )}
                    </Card>
                  );
                })}
              </div>
              <button type="button" className={`w-full ${primaryButton}`} onClick={() => props.onTab('practice')}>
                練習へ
              </button>
            </>
          )}

          {unit.drill.length > 0 && (
            <Card className="space-y-2">
              <h2 className="text-[14px] font-bold">対応する計算ドリル</h2>
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {unit.drill.map((d) => (
                  <button key={d} type="button" className={secondaryButton} onClick={() => props.onDrill(d)}>
                    {drillLabel(d)}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </main>
      )}
    </div>
  );
};
