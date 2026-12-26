import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { gradeFields } from '../../textbook/answer';
import type { TbGrade } from '../../textbook/answer';
import type { TbProblem } from '../../textbook/types';
import { texSet, tex } from '../../textbook/surd';
import type { Field } from '../../textbook/types';
import { MathText, renderRawMathPreview } from '../MathText';
import { TbKeypad } from './TbKeypad';
import { ScratchMemo } from './ScratchMemo';
import { Card, Difficulty, Figure, TextLines, primaryButton, secondaryButton } from './shared';

export function answerText(field: Field): string {
  switch (field.type) {
    case 'value':
      return `$${tex(field.answer)}$${field.suffix ? ` ${field.suffix}` : ''}`;
    case 'set':
      return `$${texSet(field.answers)}$`;
    case 'ratio':
      return `$${field.answer.join(' : ')}$`;
    case 'expr':
      return `$${field.canonical.replace(/²/g, '^2')}$`;
    case 'choice':
      return field.options[field.correct] ?? '';
  }
}

interface Props {
  nextProblem: (recentKeys: string[]) => TbProblem;
  onRecord: (problem: TbProblem, correct: boolean) => void;
}

export const Practice: React.FC<Props> = ({ nextProblem, onRecord }) => {
  const [problem, setProblem] = useState<TbProblem>(() => nextProblem([]));
  const recent = useRef<string[]>([problem.key]);
  const [inputs, setInputs] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [grade, setGrade] = useState<(TbGrade & { perField?: TbGrade[] }) | null>(null);
  /** 自動採点できる欄の結果。記述問題は自己採点がそろうまで記録しない */
  const [done, setDone] = useState<{ auto: boolean; final: boolean | null; skipped?: boolean } | null>(null);
  const [hints, setHints] = useState(0);
  const [checks, setChecks] = useState<boolean[]>([]);
  const [expanded, setExpanded] = useState(false);
  /** 次の問題へ進むたびに増やし、計算欄を新しい紙にする */
  const [sheet, setSheet] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const fieldRefs = useRef<(HTMLElement | null)[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  const { fields, proof } = problem;
  const field = fields[active];
  const typed = field && field.type !== 'choice';

  const goNext = useCallback(() => {
    const next = nextProblem(recent.current);
    recent.current = [...recent.current.slice(-11), next.key];
    setProblem(next);
    setInputs([]);
    setActive(0);
    setGrade(null);
    setDone(null);
    setHints(0);
    setChecks([]);
    setExpanded(false);
    setSheet((n) => n + 1);
    topRef.current?.scrollTo({ top: 0 });
  }, [nextProblem]);

  const finish = useCallback(
    (correct: boolean) => {
      setDone((d) => ({ ...d, auto: d?.auto ?? correct, final: correct }));
      onRecord(problem, correct);
    },
    [onRecord, problem],
  );

  const edit = useCallback(
    (fn: (v: string) => string) => {
      if (done || !typed) return;
      setGrade(null);
      setInputs((prev) => {
        const next = [...prev];
        next[active] = fn(next[active] ?? '').slice(0, 32);
        return next;
      });
    },
    [done, typed, active],
  );

  const choose = (i: number, option: number) => {
    if (done) return;
    setGrade(null);
    setActive(i);
    setInputs((prev) => {
      const next = [...prev];
      next[i] = String(option);
      return next;
    });
  };

  const filled = fields.every((_, i) => (inputs[i] ?? '').trim().length > 0);
  const canSubmit = done ? done.final !== null : filled || (inputs[active] ?? '').trim().length > 0;

  const submit = useCallback(() => {
    if (done) {
      if (done.final !== null) goNext();
      return;
    }
    if (!fields.every((_, i) => (inputs[i] ?? '').trim().length > 0)) {
      const empty = fields.findIndex((_, i) => !(inputs[i] ?? '').trim());
      if (empty >= 0 && (inputs[active] ?? '').trim()) setActive(empty);
      return;
    }
    const result = gradeFields(fields, inputs);
    setGrade(result);
    if (result.status === 'format' || result.status === 'needs_simplification') return;
    const correct = result.status === 'correct';
    if (proof) setDone({ auto: correct, final: null });
    else {
      setDone({ auto: correct, final: correct });
      onRecord(problem, correct);
    }
  }, [done, fields, inputs, active, proof, problem, onRecord, goNext]);

  const reveal = () => {
    setGrade(null);
    if (proof) setDone({ auto: false, final: null, skipped: true });
    else finish(false);
  };

  useEffect(() => {
    if (done) resultRef.current?.scrollIntoView({ block: 'nearest' });
  }, [done]);

  // 入力中の欄と、形式の注意が、問題の枠の外に隠れないようにする
  const typedSomething = inputs.some(Boolean) || active > 0;
  useEffect(() => {
    if (!done && typedSomething) fieldRefs.current[active]?.scrollIntoView({ block: 'nearest' });
  }, [inputs, active, done, typedSomething]);
  useEffect(() => {
    if (grade && !done) alertRef.current?.scrollIntoView({ block: 'nearest' });
  }, [grade, done]);

  /** Tab でボタンを選んでいる間だけ、Enter はそのボタンを押す */
  const tabbing = useRef(false);
  useEffect(() => {
    const onPointer = () => {
      tabbing.current = false;
    };
    window.addEventListener('pointerdown', onPointer);
    return () => window.removeEventListener('pointerdown', onPointer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onButton = (e.target as HTMLElement).tagName === 'BUTTON';
      if (e.key === 'Enter' && tabbing.current && onButton) return;
      const map: Record<string, string> = { '^': '²', r: '√', R: '√', p: '±', P: '±' };
      if (e.key === 'Enter') submit();
      else if (e.key === 'Backspace') edit((v) => v.slice(0, -1));
      else if (e.key === 'Escape') edit(() => '');
      else if (e.key === 'Tab' && fields.length > 1 && !done) {
        setActive((a) => (a + (e.shiftKey ? fields.length - 1 : 1)) % fields.length);
      } else if (e.key === 'Tab') {
        tabbing.current = true;
        return;
      } else if (field?.type === 'choice' && /^[1-9]$/.test(e.key)) {
        if (Number(e.key) <= field.options.length) choose(active, Number(e.key) - 1);
      } else if (/^[0-9+\-/,.:()xy±²√]$/.test(e.key) || e.key in map) edit((v) => v + (map[e.key] ?? e.key));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className={`tb-text tb-practice lg:gap-4 lg:px-4 ${expanded ? 'tb-expanded' : ''}`}>
      <div className="tb-work">
      <div ref={topRef} className="tb-problem px-4 lg:px-0 py-2 space-y-2">
        <Card className="tb-card space-y-3">
          <div className="tb-meta flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[12px] font-semibold text-[var(--ink-secondary)]">{problem.title}</span>
            <Difficulty level={problem.difficulty} />
          </div>
          <p className="tb-prompt text-[16px] leading-loose">
            <MathText text={problem.prompt} />
          </p>
          <Figure svg={problem.figure} />
          {problem.figure && (
            <p className="text-[11px] text-[var(--ink-muted)]">図は模式図（長さや角度は正確とは限りません）</p>
          )}
        </Card>

        <div className="space-y-2">
          {fields.map((f, i) => {
            const state = done ? grade?.perField?.[i]?.status : undefined;
            const border =
              state === 'correct'
                ? 'border-[var(--success)]'
                : state === 'incorrect'
                  ? 'border-[var(--danger)]'
                  : !done && active === i
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--border)]';
            return f.type === 'choice' ? (
              <fieldset
                key={i}
                ref={(el) => {
                  fieldRefs.current[i] = el;
                }}
                className={`rounded-[10px] border-2 ${border} bg-[var(--bg-elevated)] p-2`}>
                <legend className="px-1 text-[12px] font-semibold text-[var(--ink-secondary)]">
                  <MathText text={f.label} />
                </legend>
                <div className="flex flex-wrap gap-2">
                  {f.options.map((o, j) => (
                    <button
                      key={j}
                      type="button"
                      aria-pressed={inputs[i] === String(j)}
                      onClick={() => choose(i, j)}
                      className={`min-h-[44px] px-3 rounded-[8px] border text-[14px] text-left ${
                        inputs[i] === String(j)
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] font-semibold'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      <MathText text={o} />
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : (
              <button
                key={i}
                ref={(el) => {
                  fieldRefs.current[i] = el;
                }}
                type="button"
                onClick={() => {
                  setActive(i);
                  setExpanded(false);
                }}
                className={`w-full min-h-[48px] px-3 rounded-[10px] border-2 ${border} bg-[var(--bg-elevated)] flex items-center justify-between gap-3`}
              >
                <span className="text-[13px] font-semibold text-[var(--ink-secondary)] text-left">
                  <MathText text={f.label} />
                </span>
                <span className="text-[20px] font-bold flex items-center gap-1 min-w-0 break-all">
                  {'prefix' in f && f.prefix ? <MathText text={f.prefix} /> : null}
                  {inputs[i] ? (
                    renderRawMathPreview(inputs[i]!)
                  ) : (
                    <span className="text-[13px] font-normal text-[var(--ink-muted)]">
                      {f.type === 'set' ? '解が2つならコンマか±' : f.type === 'ratio' ? '例 2:3' : '入力'}
                    </span>
                  )}
                  {f.type === 'value' && f.suffix ? (
                    <span className="text-[14px] font-normal">{f.suffix}</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>

        {grade && !done && (
          <p
            ref={alertRef}
            role="alert"
            className="rounded-[10px] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning)] px-3 py-2 text-[13px] font-semibold"
          >
            {grade.message}
          </p>
        )}

        {hints > 0 && !done && (
          <Card className="space-y-1.5 text-[14px]">
            {problem.hints.slice(0, hints).map((h, i) => (
              <p key={i}>
                <span className="font-semibold text-[var(--ink-secondary)]">ヒント{i + 1}　</span>
                <MathText text={h} />
              </p>
            ))}
          </Card>
        )}

        {!done && (
          <div className="flex gap-2">
            {hints < problem.hints.length && (
              <button type="button" className={`flex-1 ${secondaryButton}`} onClick={() => setHints(hints + 1)}>
                ヒント（{hints + 1}/{problem.hints.length}）
              </button>
            )}
            <button type="button" className={`flex-1 ${secondaryButton}`} onClick={reveal}>
              {proof ? '模範解答を見る' : '解説を見る（×で記録）'}
            </button>
          </div>
        )}

        {done && (
          <div ref={resultRef} className="space-y-3">
            {!proof && (
              <p
                role="status"
                className={`rounded-[10px] border px-3 py-2 flex items-center gap-2 font-bold ${
                  done.final
                    ? 'bg-[var(--success-bg)] border-[var(--success-border)] text-[var(--success)]'
                    : 'bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger)]'
                }`}
              >
                {done.final ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {done.final ? '正解' : '不正解（復習に登録しました）'}
              </p>
            )}
            <Card className="space-y-2 text-[14px]">
              <h3 className="font-bold">答え</h3>
              {fields.map((f, i) => (
                <p key={i}>
                  <span className="text-[var(--ink-secondary)]">
                    <MathText text={f.label} />{f.label.endsWith('=') ? ' ' : '：'}
                  </span>
                  <MathText text={answerText(f)} />
                </p>
              ))}
              <h3 className="font-bold pt-1">解説</h3>
              <TextLines lines={problem.solution} />
            </Card>

            {proof && (
              <Card className="space-y-2 text-[14px]">
                <h3 className="font-bold">模範解答</h3>
                <TextLines lines={proof.model} />
                <h3 className="font-bold pt-2">自己採点（書けていたものに印）</h3>
                {proof.checklist.map((c, i) => (
                  <label key={i} className="flex items-start gap-2 min-h-[44px] py-1">
                    <input
                      type="checkbox"
                      className="w-5 h-5 mt-0.5 shrink-0 accent-[var(--accent)]"
                      checked={!!checks[i]}
                      disabled={done.final !== null}
                      onChange={(e) => {
                        const next = [...checks];
                        next[i] = e.target.checked;
                        setChecks(next);
                      }}
                    />
                    <span>
                      <MathText text={c} />
                    </span>
                  </label>
                ))}
                {fields.length > 0 && !done.auto && done.final === null && (
                  <p className="text-[var(--danger)] font-semibold">
                    {done.skipped
                      ? '穴埋めを答えずに模範解答を開いたため、記録は×になります。'
                      : '穴埋めに誤りがあるため、記録は×になります。'}
                  </p>
                )}
                {done.final === null ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={`flex-1 ${primaryButton}`}
                      disabled={fields.length > 0 && !done.auto}
                      onClick={() => finish(true)}
                    >
                      ○ 書けた
                    </button>
                    <button type="button" className={`flex-1 ${secondaryButton}`} onClick={() => finish(false)}>
                      × 書けなかった
                    </button>
                  </div>
                ) : (
                  <p role="status" className="font-bold">
                    {done.final ? '○ で記録しました' : '× で記録しました（復習に登録）'}
                  </p>
                )}
              </Card>
            )}
          </div>
        )}
      </div>
      <ScratchMemo key={sheet} expanded={expanded} onExpanded={setExpanded} />
      </div>

      <div
        className={`tb-answer ${!done && typed ? 'tb-answer-keys' : ''} shrink-0 px-3 lg:px-0 pt-1.5 lg:pt-3 safe-bottom border-t lg:border-t-0 border-[var(--border-subtle)]`}
      >
        {done ? (
          <button
            type="button"
            className={`w-full ${primaryButton}`}
            disabled={done.final === null}
            onClick={goNext}
          >
            {done.final === null ? '自己採点を選ぶと次へ進めます' : '次の問題へ'}
          </button>
        ) : typed ? (
          <TbKeypad
            withLetters={field.type === 'expr'}
            canSubmit={canSubmit}
            submitLabel={filled || fields.length === 1 ? '決定' : '次の欄'}
            onToken={(t) => edit((v) => v + t)}
            onBackspace={() => edit((v) => v.slice(0, -1))}
            onClear={() => edit(() => '')}
            onSubmit={submit}
          />
        ) : (
          <button type="button" className={`w-full ${primaryButton}`} disabled={!filled} onClick={submit}>
            決定
          </button>
        )}
        <p className="hidden lg:block pt-2 text-[12px] text-[var(--ink-muted)]">
          キーボード：数字・- ・/（分数）・, ・: ／ r＝√ ／ p＝± ／ ^＝² ／ Enter＝決定・次へ ／ Tab＝欄の移動
        </p>
      </div>
    </div>
  );
};
