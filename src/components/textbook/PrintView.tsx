import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Printer, RotateCcw } from 'lucide-react';
import { getLocalDateString } from '../../storage/progressStore';
import type { PersistedProgress } from '../../storage/progressStore';
import { difficultyLabel, difficultyRange } from '../../textbook/label';
import {
  currentUnit,
  defaultVariantForDate,
  diffDays,
  formatDateWithWeekday,
  isAdvancePrint,
  MAX_ADVANCE_DAYS,
  PRINT_PLAN,
  roleOf,
  shortDateWithWeekday,
} from '../../textbook/print';
import type { Role, Variant } from '../../textbook/print';
import { getUnit, UNITS } from '../../textbook/registry';
import { addDays } from '../../textbook/state';
import type { PrintItem, PrintRecord } from '../../textbook/state';
import type { Field, Lesson, UnitDef } from '../../textbook/types';
import { MathText } from '../MathText';
import { answerText } from './Practice';
import { Figure, Header, primaryButton, secondaryButton } from './shared';
import './print.css';

const ROLE_LABEL: Record<Role, string> = {
  review: '復習',
  weak: '苦手補強',
  practice: '練習',
  applied: '演習',
  proof: '記述',
};
const VARIANT_LABEL: Record<Variant, string> = { weekday: '平日版', holiday: '休日版' };

interface Numbered {
  item: PrintItem;
  no: number;
}

/** 中身が枠より大きいときは、文字の大きさを下げて収める（切れないようにする） */
const Fit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const b = box.current!;
    const c = inner.current!;
    let zoom = 1;
    c.style.setProperty('zoom', '1');
    // 表示倍率の影響を受けないレイアウト上の高さで比べる
    while (zoom > 0.6 && c.offsetHeight * zoom > b.clientHeight) {
      zoom -= 0.03;
      c.style.setProperty('zoom', String(zoom));
    }
  });
  return (
    <div ref={box} className="pr-fit">
      <div ref={inner} className="pr-flow">
        {children}
      </div>
    </div>
  );
};

const StepBar: React.FC<{ step: number; title: string }> = ({ step, title }) => (
  <div className="pr-step">
    <span>STEP {step}</span>
    {title}
  </div>
);

const LessonBlock: React.FC<{ lesson: Lesson }> = ({ lesson }) => (
  <div className="pr-card">
    <h3>{lesson.title}</h3>
    <div className="pr-lesson">
      <div>
        <p className="pr-formula">
          <MathText text={lesson.formula} />
        </p>
        {lesson.why.map((line, i) => (
          <p key={i}>
            <MathText text={line} />
          </p>
        ))}
      </div>
      {lesson.figure && <Figure svg={lesson.figure} />}
    </div>
    <p className="pr-ng">
      <b>NG</b> <MathText text={lesson.ng} />
    </p>
    <p className="pr-ok">
      <b>OK</b> <MathText text={lesson.ok} />
    </p>
  </div>
);

const Examples: React.FC<{ unit: UnitDef }> = ({ unit }) => (
  <>
    {unit.examples.slice(0, 2).map((ex, i) => (
      <div key={i} className="pr-card">
        <h3>
          例題{i + 1}　{ex.title}
          <span className="pr-diff">{difficultyLabel(ex.difficulty)}</span>
        </h3>
        <div className="pr-lesson">
          <div>
            <p>
              <MathText text={ex.prompt} />
            </p>
            <div className="pr-solution">
              {ex.steps.map((s, j) => (
                <p key={j}>
                  <MathText text={s} />
                </p>
              ))}
            </div>
          </div>
          {ex.figure && <Figure svg={ex.figure} />}
        </div>
      </div>
    ))}
  </>
);

const AnswerSlot: React.FC<{ field: Field }> = ({ field }) => (
  <div className="pr-slot">
    <span>
      <MathText text={field.label} />
    </span>
    {field.type === 'choice' ? (
      <span className="pr-choices">
        {field.options.map((o, i) => (
          <span key={i}>
            ○ <MathText text={o} />
          </span>
        ))}
      </span>
    ) : (
      <>
        {'prefix' in field && field.prefix ? <MathText text={field.prefix} /> : null}
        <i />
        {field.type === 'value' && field.suffix ? <span>{field.suffix}</span> : null}
      </>
    )}
  </div>
);

const Question: React.FC<Numbered & { proofLines?: number }> = ({ item, no, proofLines }) => {
  const p = item.problem;
  return (
    <div className={proofLines ? 'pr-question pr-proof' : 'pr-question'}>
      <div className="pr-qhead">
        <b>問{no}</b>
        <span className="pr-role">{ROLE_LABEL[roleOf(item)]}</span>
        <span className="pr-diff">{difficultyLabel(p.difficulty)}</span>
      </div>
      <div className={proofLines && p.figure ? 'pr-side' : 'pr-stack'}>
        <p className="pr-prompt">
          <MathText text={p.prompt} />
        </p>
        {p.figure && <Figure svg={p.figure} />}
      </div>
      {proofLines ? (
        <>
          {!p.proof && <p className="pr-note">解き方を、式と言葉で下の欄に書く。</p>}
          {p.fields.length > 0 && (
            <div className="pr-answers">
              {p.fields.map((f, i) => (
                <AnswerSlot key={i} field={f} />
              ))}
            </div>
          )}
          <div className="pr-ruled">
            {Array.from({ length: proofLines }, (_, i) => (
              <div key={i} />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="pr-grid" aria-label="計算欄" />
          <div className="pr-answers">
            {p.fields.map((f, i) => (
              <AnswerSlot key={i} field={f} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const Sheet: React.FC<{
  print: PrintRecord;
  unit: UnitDef;
  page: string;
  today: string;
  children: React.ReactNode;
}> = ({ print, unit, page, today, children }) => {
  const advance = isAdvancePrint(print, today);
  return (
    <section className="pr-sheet">
      <div className="pr-head">
        <span className="pr-title">
          <b>Math Sprint 今日のプリント｜{unit.title}</b>
          {advance && <span className="pr-advance">先取り</span>}
        </span>
        <span className="pr-date">
          {formatDateWithWeekday(print.date)}　{VARIANT_LABEL[print.variant]}（目安 {PRINT_PLAN[print.variant].minutes}）
        </span>
        <span className="pr-range">
          全体難易度 {difficultyRange(print.items.map((i) => i.problem.difficulty))}
          {advance && print.createdOn ? `　／　作成日 ${formatDateWithWeekday(print.createdOn)}` : ''}
        </span>
      </div>
      <div className="pr-body">{children}</div>
      <div className="pr-foot">
        <span>分数で答える（小数は使わない）。図は模式図</span>
        <span>{page}</span>
      </div>
    </section>
  );
};

const Pair: React.FC<{ list: Numbered[] }> = ({ list }) => (
  <div className="pr-rows">
    {list.map((q) => (
      <Question key={q.item.id} {...q} />
    ))}
  </div>
);

const Quad: React.FC<{ list: Numbered[] }> = ({ list }) => (
  <div className="pr-quad">
    {list.map((q) => (
      <Question key={q.item.id} {...q} />
    ))}
  </div>
);

function questionPages(print: PrintRecord, unit: UnitDef): React.ReactNode[] {
  const numbered = print.items.map((item, i) => ({ item, no: i + 1 }));
  const basic = numbered.filter((q) => !['applied', 'proof'].includes(roleOf(q.item)));
  const applied = numbered.filter((q) => roleOf(q.item) === 'applied');
  const proof = numbered.find((q) => roleOf(q.item) === 'proof');
  const lessons = (
    <>
      <StepBar step={1} title="解説（公式と、なぜ成り立つか）" />
      <Fit>
        {unit.lessons.map((l, i) => (
          <LessonBlock key={i} lesson={l} />
        ))}
      </Fit>
    </>
  );
  const examples = (
    <>
      <StepBar step={1} title="例題" />
      <div className="pr-examples">
        <Fit>
          <Examples unit={unit} />
        </Fit>
      </div>
      <StepBar step={2} title="練習" />
      <Quad list={basic.slice(0, 2)} />
    </>
  );
  const practice = (
    <>
      <StepBar step={2} title="練習" />
      <Quad list={basic.slice(2, 6)} />
    </>
  );
  const proofBlock = (lines: number) => proof && <Question {...proof} proofLines={lines} />;

  if (print.variant === 'weekday') {
    return [
      lessons,
      examples,
      practice,
      <>
        <StepBar step={3} title="演習" />
        <Pair list={applied.slice(0, 1)} />
        {proofBlock(8)}
      </>,
    ];
  }
  return [
    lessons,
    examples,
    practice,
    <>
      <StepBar step={2} title="練習" />
      <Quad list={basic.slice(6, 8)} />
      <StepBar step={3} title="演習" />
      <Pair list={applied.slice(0, 1)} />
    </>,
    <>
      <StepBar step={3} title="演習" />
      <Pair list={applied.slice(1, 3)} />
    </>,
    <>
      <StepBar step={3} title="演習" />
      <Pair list={applied.slice(3, 4)} />
      {proofBlock(9)}
    </>,
  ];
}

const AnswerBlock: React.FC<Numbered> = ({ item, no }) => (
  <div className="pr-card pr-answer">
    <h3>
      問{no}
      <span className="pr-diff">{item.problem.title}</span>
    </h3>
    <p className="pr-key">
      {item.problem.fields.map((f, i) => (
        <span key={i}>
          <MathText text={f.label} />{f.label.endsWith('=') ? ' ' : '：'}<MathText text={answerText(f)} />
        </span>
      ))}
    </p>
    {item.problem.solution.map((s, i) => (
      <p key={i}>
        <MathText text={s} />
      </p>
    ))}
    {item.problem.proof && (
      <div className="pr-solution">
        {item.problem.proof.model.map((s, i) => (
          <p key={i}>
            <MathText text={s} />
          </p>
        ))}
        <p>
          <b>自己採点の観点</b>
        </p>
        {item.problem.proof.checklist.map((s, i) => (
          <p key={i}>
            □ <MathText text={s} />
          </p>
        ))}
      </div>
    )}
  </div>
);

/** 解答ページは高さを測って詰める */
const AnswerSheets: React.FC<{ print: PrintRecord; unit: UnitDef; today: string }> = ({ print, unit, today }) => {
  const measure = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][]>([]);
  useLayoutEffect(() => {
    const el = measure.current!;
    const max = el.parentElement!.clientHeight - 4;
    const result: number[][] = [[]];
    let used = 0;
    Array.from(el.children).forEach((child, i) => {
      const h = (child as HTMLElement).offsetHeight + 8;
      if (used + h > max && result.at(-1)!.length) {
        result.push([]);
        used = 0;
      }
      result.at(-1)!.push(i);
      used += h;
    });
    setPages(result);
  }, [print]);

  return (
    <>
      <section className="pr-sheet pr-measure" aria-hidden="true">
        <div className="pr-head">
          <b>測定用</b>
          <span className="pr-range">全体難易度</span>
        </div>
        <div className="pr-body">
          <div ref={measure}>
            {print.items.map((item, i) => (
              <AnswerBlock key={item.id} item={item} no={i + 1} />
            ))}
          </div>
        </div>
        <div className="pr-foot">
          <span>測定用</span>
        </div>
      </section>
      {pages.map((indexes, p) => (
        <Sheet key={p} print={print} unit={unit} page={`解答 ${p + 1} / ${pages.length}`} today={today}>
          <Fit>
            {indexes.map((i) => (
              <AnswerBlock key={print.items[i]!.id} item={print.items[i]!} no={i + 1} />
            ))}
          </Fit>
        </Sheet>
      ))}
    </>
  );
};

/** 画面では紙を画面幅に合わせて縮小して見せる */
function useSheetScale(): number {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => setScale(Math.min(1, (document.documentElement.clientWidth - 16) / 794));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
}

function relativeDateLabel(date: string, today: string): string {
  const gap = diffDays(today, date);
  if (gap === 0) return '今日';
  if (gap === 1) return '翌日・先取り';
  if (gap > 1) return `${gap}日後・先取り`;
  return '過去の日付';
}

function printStatusSuffix(print: PrintRecord): string {
  const tags: string[] = [];
  if (print.printedAt) tags.push('印刷済み');
  if (print.items.every((i) => i.result !== null)) tags.push('採点済み');
  return tags.length > 0 ? `（${tags.join('・')}）` : '';
}

interface Props {
  progress: PersistedProgress;
  onBack: () => void;
  /** 指定した対象日・版・単元で新しいプリントを作って保存し、その ID を返す */
  onCreate: (variant: Variant, date: string, unitId: string) => string;
  /** 教科書の「現在の単元」を更新する */
  onSetCurrentUnit?: (unitId: string) => void;
  onMarkPrinted?: (printId: string) => void;
  onResults: (printId: string, results: Record<string, boolean>) => void;
  /** テスト用に今日の日付を指定する */
  today?: string;
}

export const PrintView: React.FC<Props> = ({
  progress,
  onBack,
  onCreate,
  onSetCurrentUnit,
  onMarkPrinted,
  onResults,
  today: todayProp,
}) => {
  const today = todayProp ?? getLocalDateString();
  const prints = progress.textbook.prints;
  const currentTextbookUnit = currentUnit(progress);
  const [selected, setSelected] = useState<string | null>(prints[0]?.id ?? null);
  const [targetDate, setTargetDate] = useState<string>(() => {
    const first = prints[0]?.date;
    return first && first >= today && diffDays(today, first) <= MAX_ADVANCE_DAYS ? first : today;
  });
  const [targetUnitId, setTargetUnitId] = useState<string>(() => currentUnit(progress).id);
  const [withAnswers, setWithAnswers] = useState(false);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const scale = useSheetScale();
  const print = prints.find((p) => p.id === selected);
  const unit = print ? getUnit(print.unitId) : undefined;
  const targetUnit = getUnit(targetUnitId) ?? currentTextbookUnit;
  const targetUnitIndex = UNITS.findIndex((u) => u.id === targetUnit.id);
  const isCurrentTextbookUnit = targetUnit.id === currentTextbookUnit.id;
  const phase0Units = UNITS.filter((u) => u.phase === 'phase0');
  const phase1Units = UNITS.filter((u) => u.phase === 'phase1');

  const targetOffset = diffDays(today, targetDate);
  const recommendedVariant = defaultVariantForDate(targetDate);
  const variants: Variant[] =
    recommendedVariant === 'holiday' ? ['holiday', 'weekday'] : ['weekday', 'holiday'];

  const createPrint = (v: Variant, date: string, unitId: string) => {
    setTargetDate(date);
    setTargetUnitId(unitId);
    setSelected(onCreate(v, date, unitId));
    setMarks({});
  };

  const selectDate = (date: string) => {
    setTargetDate(date);
    const existing = prints.find((p) => p.date === date && p.unitId === targetUnit.id);
    if (existing) {
      setSelected(existing.id);
      setMarks({});
    }
  };

  const selectUnit = (nextUnitId: string) => {
    setTargetUnitId(nextUnitId);
    const existing = prints.find((p) => p.date === targetDate && p.unitId === nextUnitId);
    if (existing) {
      setSelected(existing.id);
      setMarks({});
    }
  };

  const handleStepDate = (delta: number) => {
    const next = addDays(targetDate, delta);
    const gap = diffDays(today, next);
    if (gap < 0 || gap > MAX_ADVANCE_DAYS) return;
    selectDate(next);
  };

  const handleStepUnit = (delta: number) => {
    const next = UNITS[targetUnitIndex + delta];
    if (!next) return;
    selectUnit(next.id);
  };

  const handleReturnToday = () => {
    selectDate(today);
  };

  const handleReturnTodayPrint = () => {
    setTargetDate(today);
    const matched =
      prints.find((p) => p.date === today && p.unitId === targetUnit.id) ??
      prints.find((p) => p.date === today);
    if (matched) {
      setSelected(matched.id);
      if (getUnit(matched.unitId)) setTargetUnitId(matched.unitId);
      setMarks({});
    }
  };

  const handlePrint = () => {
    if (!print) return;
    onMarkPrinted?.(print.id);
    window.print();
  };

  const pages = print && unit ? questionPages(print, unit) : [];
  const unrecorded = print?.items.filter((i) => i.result === null) ?? [];
  const allGraded = !!print && unrecorded.length === 0;
  const printIsAdvance = print ? isAdvancePrint(print, today) : false;

  // 現在表示中のプリントを基準に次の日を計算する（過去プリント表示時は今日を基準にする）
  const anchorDate = print && print.date >= today ? print.date : today;
  const nextDate = addDays(anchorDate, 1);
  const canAdvanceNext = diffDays(today, nextDate) <= MAX_ADVANCE_DAYS;
  const nextVariant = defaultVariantForDate(nextDate);
  const existingNextPrint = prints.find((p) => p.date === nextDate && p.unitId === targetUnit.id);
  const hasSavedForTarget = prints.some((p) => p.date === targetDate && p.unitId === targetUnit.id);
  const isShowingOtherTarget = !!print && (print.date !== targetDate || print.unitId !== targetUnit.id);

  const stepperButton =
    'min-h-[44px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-[13px] font-semibold text-[var(--ink)] flex items-center justify-center gap-1 disabled:opacity-40';
  const neutralCreateButton =
    'min-h-[44px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--ink)] font-semibold text-[14px] flex items-center justify-center gap-2 px-3';
  const emphasizeCreate = !print || (isShowingOtherTarget && !hasSavedForTarget);

  return (
    <div className="pr-root">
      <div className="pr-screen text-[var(--ink)]">
        <Header title="今日のプリント" onBack={onBack} />
        <div className="max-w-[794px] mx-auto px-4 py-3 space-y-3">
          {/* 対象日・単元の切替と新規作成 */}
          <section
            aria-label="対象日・単元とプリント作成"
            className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] text-[var(--ink-muted)]">作成する対象日</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-bold tabular-nums">
                    {formatDateWithWeekday(targetDate)}
                  </span>
                  <span
                    className={`inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${
                      targetOffset > 0
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {relativeDateLabel(targetDate, today)}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className={stepperButton}
                  disabled={targetOffset <= 0}
                  onClick={() => handleStepDate(-1)}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  前の日
                </button>
                <button
                  type="button"
                  className={stepperButton}
                  disabled={targetOffset >= MAX_ADVANCE_DAYS}
                  onClick={() => handleStepDate(1)}
                >
                  次の日
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
                {targetDate !== today && (
                  <button type="button" className={stepperButton} onClick={handleReturnToday}>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    今日へ戻す
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <label htmlFor="print-unit-select" className="text-[12px] text-[var(--ink-muted)]">
                    作成する単元
                  </label>
                  {isCurrentTextbookUnit && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      教科書の現在の単元
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    className={stepperButton}
                    disabled={targetUnitIndex <= 0}
                    onClick={() => handleStepUnit(-1)}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    前の単元
                  </button>
                  <button
                    type="button"
                    className={stepperButton}
                    disabled={targetUnitIndex < 0 || targetUnitIndex >= UNITS.length - 1}
                    onClick={() => handleStepUnit(1)}
                  >
                    次の単元
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <select
                  id="print-unit-select"
                  aria-label="作成する単元"
                  className="w-full sm:flex-1 min-w-0 min-h-[44px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 text-[14px] font-semibold text-[var(--ink)]"
                  value={targetUnit.id}
                  onChange={(e) => selectUnit(e.target.value)}
                >
                  <optgroup label="Phase 0（中学範囲）">
                    {phase0Units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.order}. {u.title}
                        {u.id === currentTextbookUnit.id ? '（現在の単元）' : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Phase 1（高校の入口）">
                    {phase1Units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.order}. {u.title}
                        {u.id === currentTextbookUnit.id ? '（現在の単元）' : ''}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {!isCurrentTextbookUnit && onSetCurrentUnit && (
                  <button
                    type="button"
                    className={`${stepperButton} shrink-0 whitespace-nowrap`}
                    onClick={() => onSetCurrentUnit(targetUnit.id)}
                  >
                    現在の単元にも設定する
                  </button>
                )}
              </div>

              {!isCurrentTextbookUnit && (
                <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
                  この画面では「{targetUnit.title}」でプリントを作成します。教科書の現在の単元は「
                  {currentTextbookUnit.title}」のままです。
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {variants.map((v, i) => (
                <button
                  key={v}
                  type="button"
                  className={
                    i === 0 ? (emphasizeCreate ? primaryButton : secondaryButton) : neutralCreateButton
                  }
                  onClick={() => createPrint(v, targetDate, targetUnit.id)}
                >
                  {VARIANT_LABEL[v]}を作る（{PRINT_PLAN[v].pages}ページ）
                </button>
              ))}
            </div>
            <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
              {recommendedVariant === 'holiday' ? (
                <>
                  土日のため<span className="whitespace-nowrap">休日版（6ページ）</span>
                  が自動で選ばれています。<span className="whitespace-nowrap">平日版（4ページ）</span>
                  も作成できます。
                </>
              ) : (
                <>
                  平日のため<span className="whitespace-nowrap">平日版（4ページ）</span>
                  が自動で選ばれています。<span className="whitespace-nowrap">休日版（6ページ）</span>
                  も作成できます。
                </>
              )}
            </p>
            {isShowingOtherTarget && !hasSavedForTarget && (
              <p className="text-[12px] text-[var(--accent)] font-medium">
                {shortDateWithWeekday(targetDate)}・{targetUnit.title}
                のプリントはまだ作成されていません。上のボタンから作成できます。
              </p>
            )}
          </section>

          {prints.length > 0 && (
            <label className="block text-[13px]">
              <span className="font-semibold">保存したプリント</span>
              <select
                className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 tabular-nums"
                value={selected ?? ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelected(id);
                  setMarks({});
                  const found = prints.find((p) => p.id === id);
                  if (found) {
                    if (found.date >= today && diffDays(today, found.date) <= MAX_ADVANCE_DAYS) {
                      setTargetDate(found.date);
                    }
                    if (getUnit(found.unitId)) {
                      setTargetUnitId(found.unitId);
                    }
                  }
                }}
              >
                {prints.map((p) => {
                  const advance = isAdvancePrint(p, today);
                  return (
                    <option key={p.id} value={p.id}>
                      {formatDateWithWeekday(p.date)} {advance ? '【先取り】' : ''}
                      {VARIANT_LABEL[p.variant]}｜{getUnit(p.unitId)?.title ?? p.unitId}
                      {printStatusSuffix(p)}
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          {print && (
            <section
              aria-label="表示中のプリント操作"
              className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                <span className="font-bold tabular-nums">{formatDateWithWeekday(print.date)}</span>
                <span className="text-[var(--ink-secondary)]">
                  {VARIANT_LABEL[print.variant]}（{PRINT_PLAN[print.variant].pages}ページ）｜
                  {unit?.title ?? print.unitId}
                </span>
                {printIsAdvance && (
                  <span className="inline-flex items-center rounded-[6px] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                    先取り
                  </span>
                )}
                {print.printedAt && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    印刷済み
                  </span>
                )}
                {allGraded && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    採点済み
                  </span>
                )}
              </div>

              <label className="flex items-center gap-2 min-h-[44px] text-[14px]">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-[var(--accent)]"
                  checked={withAnswers}
                  onChange={(e) => setWithAnswers(e.target.checked)}
                />
                解答・解説も印刷する（別ページ）
              </label>

              <button type="button" className={`w-full ${primaryButton}`} onClick={handlePrint}>
                <Printer className="w-4 h-4" aria-hidden="true" />
                A4で印刷する
              </button>

              {(canAdvanceNext || print.date !== today) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  {canAdvanceNext && (
                    <button
                      type="button"
                      className={`flex-1 flex-wrap py-2 text-center ${secondaryButton}`}
                      onClick={() => {
                        if (existingNextPrint) {
                          setSelected(existingNextPrint.id);
                          setTargetDate(existingNextPrint.date);
                          setTargetUnitId(existingNextPrint.unitId);
                          setMarks({});
                        } else {
                          createPrint(nextVariant, nextDate, targetUnit.id);
                        }
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {existingNextPrint ? '次の日の分を開く' : '次の日の分を先取りする'}
                      </span>
                      <span className="tabular-nums text-[13px] font-medium">
                        （{shortDateWithWeekday(nextDate)}・
                        {VARIANT_LABEL[existingNextPrint ? existingNextPrint.variant : nextVariant]}・
                        {targetUnit.title}）
                      </span>
                    </button>
                  )}
                  {print.date !== today && (
                    <button
                      type="button"
                      className={stepperButton}
                      onClick={handleReturnTodayPrint}
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                      今日分へ戻す
                    </button>
                  )}
                </div>
              )}

              <details className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <summary className="min-h-[32px] font-semibold text-[14px] cursor-pointer leading-snug">
                  解いた結果を入力する
                  <span className="inline-block whitespace-nowrap tabular-nums">
                    （{shortDateWithWeekday(print.date)}・未入力 {unrecorded.length}問）
                  </span>
                </summary>
                <ul className="mt-2 space-y-1.5">
                  {print.items.map((item, i) => {
                    const value = item.result ?? marks[item.id];
                    return (
                      <li key={item.id} className="flex items-center gap-2 text-[13px]">
                        <span className="flex-1 min-w-0 truncate">
                          問{i + 1}　{item.problem.title}
                        </span>
                        {[true, false].map((ok) => (
                          <button
                            key={String(ok)}
                            type="button"
                            disabled={item.result !== null}
                            aria-pressed={value === ok}
                            aria-label={`問${i + 1} ${ok ? '正解' : '不正解'}`}
                            onClick={() => setMarks({ ...marks, [item.id]: ok })}
                            className={`w-11 h-11 rounded-[8px] border text-[18px] font-bold ${
                              value === ok
                                ? 'bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]'
                                : 'border-[var(--border)] bg-[var(--bg-elevated)]'
                            }`}
                          >
                            {ok ? '○' : '×'}
                          </button>
                        ))}
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  className={`mt-3 w-full ${primaryButton}`}
                  disabled={!unrecorded.some((i) => marks[i.id] !== undefined)}
                  onClick={() => {
                    onResults(print.id, marks);
                    setMarks({});
                  }}
                >
                  結果を記録する
                </button>
                <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
                  記録した問題は復習と苦手に反映され、あとから変更できません。
                </p>
              </details>
            </section>
          )}
        </div>
      </div>

      {print && unit && (
        <div key={print.id} className="pr-sheets" style={{ zoom: scale }}>
          {pages.map((body, i) => (
            <Sheet key={i} print={print} unit={unit} page={`${i + 1} / ${pages.length}`} today={today}>
              {body}
            </Sheet>
          ))}
          <div className={withAnswers ? '' : 'pr-noprint'}>
            <AnswerSheets print={print} unit={unit} today={today} />
          </div>
        </div>
      )}
    </div>
  );
};
