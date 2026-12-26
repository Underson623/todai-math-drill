import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import type { PersistedProgress } from '../../storage/progressStore';
import { difficultyLabel, difficultyRange } from '../../textbook/label';
import { PRINT_PLAN, roleOf } from '../../textbook/print';
import type { Role, Variant } from '../../textbook/print';
import { getUnit } from '../../textbook/registry';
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
  children: React.ReactNode;
}> = ({ print, unit, page, children }) => (
  <section className="pr-sheet">
    <div className="pr-head">
      <b>Math Sprint 今日のプリント｜{unit.title}</b>
      <span>
        {print.date}　{VARIANT_LABEL[print.variant]}（目安 {PRINT_PLAN[print.variant].minutes}）
      </span>
      <span className="pr-range">全体難易度 {difficultyRange(print.items.map((i) => i.problem.difficulty))}</span>
    </div>
    <div className="pr-body">{children}</div>
    <div className="pr-foot">
      <span>分数で答える（小数は使わない）。図は模式図</span>
      <span>{page}</span>
    </div>
  </section>
);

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
const AnswerSheets: React.FC<{ print: PrintRecord; unit: UnitDef }> = ({ print, unit }) => {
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
        <Sheet key={p} print={print} unit={unit} page={`解答 ${p + 1} / ${pages.length}`}>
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

interface Props {
  progress: PersistedProgress;
  onBack: () => void;
  /** 新しいプリントを作って保存し、その ID を返す */
  onCreate: (variant: Variant) => string;
  onResults: (printId: string, results: Record<string, boolean>) => void;
}

export const PrintView: React.FC<Props> = ({ progress, onBack, onCreate, onResults }) => {
  const prints = progress.textbook.prints;
  const [selected, setSelected] = useState<string | null>(prints[0]?.id ?? null);
  const [withAnswers, setWithAnswers] = useState(false);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const scale = useSheetScale();
  const print = prints.find((p) => p.id === selected);
  const unit = print ? getUnit(print.unitId) : undefined;
  const weekend = [0, 6].includes(new Date().getDay());
  const variants: Variant[] = weekend ? ['holiday', 'weekday'] : ['weekday', 'holiday'];

  const create = (v: Variant) => {
    setSelected(onCreate(v));
    setMarks({});
  };

  const pages = print && unit ? questionPages(print, unit) : [];
  const unrecorded = print?.items.filter((i) => i.result === null) ?? [];

  return (
    <div className="pr-root">
      <div className="pr-screen text-[var(--ink)]">
        <Header title="今日のプリント" onBack={onBack} />
        <div className="max-w-[794px] mx-auto px-4 py-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {variants.map((v, i) => (
              <button
                key={v}
                type="button"
                className={i === 0 ? primaryButton : secondaryButton}
                onClick={() => create(v)}
              >
                {VARIANT_LABEL[v]}を新しく作る
              </button>
            ))}
          </div>
          {prints.length > 0 && (
            <label className="block text-[13px]">
              <span className="font-semibold">保存したプリント</span>
              <select
                className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-2"
                value={selected ?? ''}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setMarks({});
                }}
              >
                {prints.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.date} {VARIANT_LABEL[p.variant]}｜{getUnit(p.unitId)?.title ?? p.unitId}
                    {p.items.every((i) => i.result !== null) ? '（入力済み）' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          {print && (
            <>
              <label className="flex items-center gap-2 min-h-[44px] text-[14px]">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-[var(--accent)]"
                  checked={withAnswers}
                  onChange={(e) => setWithAnswers(e.target.checked)}
                />
                解答・解説も印刷する（別ページ）
              </label>
              <button type="button" className={`w-full ${primaryButton}`} onClick={() => window.print()}>
                <Printer className="w-4 h-4" aria-hidden="true" />
                A4で印刷する
              </button>
              <details className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <summary className="min-h-[32px] font-semibold text-[14px] cursor-pointer">
                  解いた結果を入力する（未入力 {unrecorded.length}問）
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
                                : 'border-[var(--border)]'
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
            </>
          )}
        </div>
      </div>

      {print && unit && (
        <div key={print.id} className="pr-sheets" style={{ zoom: scale }}>
          {pages.map((body, i) => (
            <Sheet key={i} print={print} unit={unit} page={`${i + 1} / ${pages.length}`}>
              {body}
            </Sheet>
          ))}
          <div className={withAnswers ? '' : 'pr-noprint'}>
            <AnswerSheets print={print} unit={unit} />
          </div>
        </div>
      )}
    </div>
  );
};
