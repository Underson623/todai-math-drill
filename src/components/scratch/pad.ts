/** 指書きメモの線の持ち方。画面や端末への保存はしない */
export interface Point {
  x: number;
  y: number;
}
export type Stroke = Point[];

export interface Pad {
  strokes: Stroke[];
  /** 一つ戻すための、操作の前の状態 */
  history: Stroke[][];
  /** 全消去のたびに変わる。書きかけの線を捨てる合図 */
  generation: number;
}

export const emptyPad: Pad = { strokes: [], history: [], generation: 0 };

export const addStroke = (pad: Pad, stroke: Stroke): Pad => ({
  ...pad,
  strokes: [...pad.strokes, stroke],
  history: [...pad.history, pad.strokes],
});

/** restorable なら、全消去も「一つ戻す」で戻せる */
export const clearPad = (pad: Pad, restorable: boolean): Pad => ({
  strokes: [],
  history: restorable && pad.strokes.length ? [...pad.history, pad.strokes] : [],
  generation: pad.generation + 1,
});

export const undoPad = (pad: Pad): Pad => {
  const previous = pad.history.at(-1);
  return previous ? { ...pad, strokes: previous, history: pad.history.slice(0, -1) } : pad;
};

/** 書いた範囲が欄より大きくなったときの縮尺。欄に収まるなら 1（拡大はしない） */
export function fitScale(strokes: Stroke[], width: number, height: number): number {
  let right = 0;
  let bottom = 0;
  for (const stroke of strokes) {
    for (const p of stroke) {
      right = Math.max(right, p.x);
      bottom = Math.max(bottom, p.y);
    }
  }
  return Math.min(1, right > 0 ? width / right : 1, bottom > 0 ? height / bottom : 1);
}
