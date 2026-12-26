/** 指・ペン・マウスで書く面。計算ドリルと教科書で共通 */
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { addStroke, clearPad, emptyPad, fitScale, undoPad } from './pad';
import type { Pad, Point, Stroke } from './pad';

export function useScratchPad(restorable = false) {
  const [pad, setPad] = useState<Pad>(emptyPad);
  return {
    pad,
    add: useCallback((stroke: Stroke) => setPad((p) => addStroke(p, stroke)), []),
    undo: useCallback(() => setPad(undoPad), []),
    clear: useCallback(() => setPad((p) => clearPad(p, restorable)), [restorable]),
    /** 新しい紙にする（戻せない） */
    reset: useCallback(() => setPad((p) => clearPad(p, false)), []),
  };
}

const LINE = 2.6;

interface Props {
  pad: Pad;
  onStroke: (stroke: Stroke) => void;
  /** 欄が小さくなったら、書いた全体が見えるように縮めて表示する */
  fit?: boolean;
  className?: string;
}

export const ScratchCanvas: React.FC<Props> = ({ pad, onStroke, fit = false, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ id: number; type: string; points: Stroke } | null>(null);
  const scale = useRef(1);
  const strokes = useRef(pad.strokes);
  strokes.current = pad.strokes;

  /** 描く前の設定。座標は書いたときの位置（CSS px）のまま扱う */
  const prepare = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return null;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr * scale.current, 0, 0, dpr * scale.current, 0, 0);
    const color = getComputedStyle(canvas).color;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(LINE, 1.6 / scale.current);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    return ctx;
  }, []);

  const paint = (ctx: CanvasRenderingContext2D, points: Point[]) => {
    const first = points[0];
    if (!first) return;
    ctx.beginPath();
    if (points.length === 1) {
      ctx.arc(first.x, first.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.moveTo(first.x, first.y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * dpr);
    const height = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    // 書いている途中は縮尺を変えない
    if (fit && !active.current) scale.current = fitScale(strokes.current, canvas.clientWidth, canvas.clientHeight);
    const ctx = prepare();
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    for (const stroke of strokes.current) paint(ctx, stroke);
    if (active.current) paint(ctx, active.current.points);
  }, [fit, prepare]);

  useLayoutEffect(() => {
    active.current = null;
  }, [pad.generation]);

  useLayoutEffect(redraw, [redraw, pad]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = new ResizeObserver(redraw);
    size.observe(canvas);
    const theme = canvas.closest('[data-theme]');
    const colors = new MutationObserver(redraw);
    if (theme) colors.observe(theme, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', redraw);
    return () => {
      size.disconnect();
      colors.disconnect();
      window.removeEventListener('resize', redraw);
    };
  }, [redraw]);

  // touch-action だけでは、素早く引いた線の直後のタップ（「戻す」など）をブラウザが捨てることがある。
  // 既定の動作は passive でないリスナーでしか止められない
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stop = (e: TouchEvent) => e.preventDefault();
    const types = ['touchstart', 'touchmove', 'touchend'] as const;
    for (const t of types) canvas.addEventListener(t, stop, { passive: false });
    return () => {
      for (const t of types) canvas.removeEventListener(t, stop);
    };
  }, []);

  const pointAt = (canvas: HTMLCanvasElement, clientX: number, clientY: number): Point => {
    const rect = canvas.getBoundingClientRect();
    let x = clientX - rect.left;
    let y = clientY - rect.top;
    if (!fit) return { x, y };
    // 欄の外へ引いた線は端で止める（外に伸びると全体が縮んでしまう）
    x = Math.min(Math.max(x, 0), rect.width);
    y = Math.min(Math.max(y, 0), rect.height);
    return { x: x / scale.current, y: y / scale.current };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // 手のひらが先に触れていたら、その線を捨ててペンを採る
    if (active.current?.type === 'touch' && e.pointerType === 'pen') {
      active.current = null;
      redraw();
    }
    // 2本目の指や手のひらは無視する
    if (active.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { id: e.pointerId, type: e.pointerType, points: [pointAt(e.currentTarget, e.clientX, e.clientY)] };
    const ctx = prepare();
    if (ctx) paint(ctx, active.current.points);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = active.current;
    if (!stroke || stroke.id !== e.pointerId) return;
    const from = stroke.points.length - 1;
    const native = e.nativeEvent;
    const events = native.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [native]) {
      stroke.points.push(pointAt(e.currentTarget, ev.clientX, ev.clientY));
    }
    const ctx = prepare();
    // 増えた分だけ描くので、線が多くなっても遅れない
    if (ctx) paint(ctx, stroke.points.slice(from));
  };

  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = active.current;
    if (!stroke || stroke.id !== e.pointerId) return;
    active.current = null;
    onStroke(stroke.points);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      className={`scratch-canvas absolute inset-0 h-full w-full touch-none select-none cursor-crosshair text-[var(--ink)] ${className}`}
    />
  );
};
