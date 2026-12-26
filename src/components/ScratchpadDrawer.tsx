import React, { useEffect } from 'react';
import { Trash2, Undo2, X } from 'lucide-react';
import { ScratchCanvas, useScratchPad } from './scratch/ScratchCanvas';

interface ScratchpadDrawerProps {
  open: boolean;
  problemKey: string;
  onClose: () => void;
}

export const ScratchpadDrawer: React.FC<ScratchpadDrawerProps> = ({
  open,
  problemKey,
  onClose,
}) => {
  const { pad, add, undo, clear, reset } = useScratchPad();
  const strokeCount = pad.strokes.length;

  // Clear automatically when problem changes
  useEffect(() => {
    reset();
  }, [problemKey, reset]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[14px] border-t border-[var(--border)] bg-[var(--bg-elevated)]"
      style={{ height: '56%' }}
      role="region"
      aria-label="指書きメモ"
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-subtle)]">
        <span className="text-[13px] font-semibold text-[var(--ink-secondary)]">
          途中計算メモ
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            disabled={strokeCount === 0}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-[8px] flex items-center justify-center gap-1 text-[13px] font-medium text-[var(--ink)] bg-[var(--bg-subtle)] disabled:opacity-40"
            aria-label="1手戻す"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
            <span>戻す</span>
          </button>
          <button
            type="button"
            onClick={clear}
            disabled={strokeCount === 0}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-[8px] flex items-center justify-center gap-1 text-[13px] font-medium text-[var(--ink)] bg-[var(--bg-subtle)] disabled:opacity-40"
            aria-label="消去"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>消去</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-[8px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            aria-label="メモを閉じる"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 w-full overflow-hidden">
        {strokeCount === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-[var(--ink-muted)]">
            指で途中計算を書けます
          </div>
        )}
        <ScratchCanvas pad={pad} onStroke={add} />
      </div>
    </div>
  );
};
