/** 教科書の問題を解くときの計算欄。最初から出ていて、端末には保存しない */
import React from 'react';
import { Maximize2, Minimize2, Trash2, Undo2 } from 'lucide-react';
import { ScratchCanvas, useScratchPad } from '../scratch/ScratchCanvas';

interface Props {
  expanded: boolean;
  onExpanded: (expanded: boolean) => void;
}

const TOOL =
  'min-h-[44px] w-[48px] rounded-[8px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold leading-none text-[var(--ink)] bg-[var(--bg-subtle)] disabled:opacity-40';

export const ScratchMemo: React.FC<Props> = ({ expanded, onExpanded }) => {
  const { pad, add, undo, clear } = useScratchPad(true);
  const empty = pad.strokes.length === 0;

  return (
    <section className="tb-memo flex gap-1.5 px-4 lg:px-0 pb-1.5" aria-label="計算欄">
      <div className="relative flex-1 min-w-0 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--bg-elevated)]">
        {empty && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-2 text-center text-[13px] text-[var(--ink-muted)]">
            ここに指やペンで計算を書けます
          </p>
        )}
        <ScratchCanvas pad={pad} onStroke={add} fit />
      </div>
      <div className="shrink-0 flex flex-col justify-end gap-1">
        <button type="button" className={TOOL} onClick={() => onExpanded(!expanded)} aria-pressed={expanded}>
          {expanded ? (
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
          )}
          {expanded ? '縮める' : '広げる'}
        </button>
        <button type="button" className={TOOL} onClick={undo} disabled={pad.history.length === 0}>
          <Undo2 className="w-4 h-4" aria-hidden="true" />
          戻す
        </button>
        <button type="button" className={TOOL} onClick={clear} disabled={empty}>
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          全消去
        </button>
      </div>
    </section>
  );
};
