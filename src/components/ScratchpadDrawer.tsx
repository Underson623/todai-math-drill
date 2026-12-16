import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, Undo2, X } from 'lucide-react';
import type { ThemeMode } from '../storage/progressStore';

interface Point {
  x: number;
  y: number;
}

interface ScratchpadDrawerProps {
  open: boolean;
  theme: ThemeMode;
  problemKey: string;
  onClose: () => void;
}

export const ScratchpadDrawer: React.FC<ScratchpadDrawerProps> = ({
  open,
  theme,
  problemKey,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const activeStrokeRef = useRef<Point[] | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.strokeStyle = theme === 'dark' ? '#F1F5F9' : '#0F172A';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawStroke = (pts: Point[]) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      const first = pts[0]!;
      if (pts.length === 1) {
        ctx.arc(first.x, first.y, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        return;
      }
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < pts.length; i += 1) {
        const p = pts[i]!;
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    };

    for (const stroke of strokesRef.current) {
      drawStroke(stroke);
    }
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current);
    }
  }, [theme]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    redraw();
  }, [redraw]);

  // Clear automatically when problem changes
  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redraw();
  }, [problemKey, redraw]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => resizeCanvas());
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [open, resizeCanvas]);

  useEffect(() => {
    if (open) redraw();
  }, [open, theme, redraw]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activeStrokeRef.current = [getLocalPoint(e)];
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    activeStrokeRef.current.push(getLocalPoint(e));
    redraw();
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redraw();
  };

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
            onClick={handleUndo}
            disabled={strokeCount === 0}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-[8px] flex items-center justify-center gap-1 text-[13px] font-medium text-[var(--ink)] bg-[var(--bg-subtle)] disabled:opacity-40"
            aria-label="1手戻す"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
            <span>戻す</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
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

      <div ref={containerRef} className="relative flex-1 w-full overflow-hidden">
        {strokeCount === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-[var(--ink-muted)]">
            指で途中計算を書けます
          </div>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-full w-full touch-none cursor-crosshair"
        />
      </div>
    </div>
  );
};
