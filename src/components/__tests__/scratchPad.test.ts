import { describe, expect, it } from 'vitest';
import { addStroke, clearPad, emptyPad, fitScale, undoPad } from '../scratch/pad';

const a = [{ x: 10, y: 10 }];
const b = [{ x: 400, y: 100 }];

describe('指書きメモの線', () => {
  it('一つ戻すと、最後の線が消える', () => {
    expect(undoPad(addStroke(addStroke(emptyPad, a), b)).strokes).toEqual([a]);
    expect(undoPad(emptyPad)).toEqual(emptyPad);
  });

  it('教科書では、全消去も戻せる', () => {
    const cleared = clearPad(addStroke(addStroke(emptyPad, a), b), true);
    expect(cleared.strokes).toEqual([]);
    expect(undoPad(cleared).strokes).toEqual([a, b]);
    expect(undoPad(undoPad(cleared)).strokes).toEqual([a]);
  });

  it('計算ドリルと新しい紙では、全消去を戻せない', () => {
    const cleared = clearPad(addStroke(emptyPad, a), false);
    expect(cleared.history).toEqual([]);
    expect(cleared.generation).toBe(1);
  });

  it('欄に収まらないときだけ縮める', () => {
    expect(fitScale([], 300, 140)).toBe(1);
    expect(fitScale([a], 300, 140)).toBe(1);
    expect(fitScale([b], 300, 140)).toBe(0.75);
    expect(fitScale([[{ x: 100, y: 280 }]], 300, 140)).toBe(0.5);
  });
});
