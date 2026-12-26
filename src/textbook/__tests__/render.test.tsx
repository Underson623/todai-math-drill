/** 画面・印刷の表示崩れ（生の記号、字体、図のラベル） */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MathText } from '../../components/MathText';
import { plainExponents } from '../../engine/mathUtils';
import { DRILL_MODULES } from '../../engine/modules';
import { textWidth } from '../figures';
import { fromBank, fromGenerator, UNITS } from '../registry';
import { makeRng } from '../rng';

const italics = (text: string) =>
  [...renderToStaticMarkup(<MathText text={text} />).matchAll(/class="math-var">([^<]*)</g)].map((m) => m[1]);

describe('計算ドリルの解き方', () => {
  it('31パターンのどれにも、数式の生の記号が出ない', () => {
    const patterns = DRILL_MODULES.flatMap((m) => m.patterns);
    expect(patterns.length).toBe(31);
    for (const pattern of patterns) {
      for (let seed = 0; seed < 200; seed += 1) {
        const q = pattern.generate(makeRng(seed));
        expect(plainExponents(q.technique), pattern.id).not.toMatch(/[\^\\${}_]/);
      }
    }
  });
});

describe('教科書の数式', () => {
  it('教科書の文章に、下付きの記号を使わない', () => {
    for (const unit of UNITS) {
      for (const l of unit.lessons) {
        for (const t of [l.formula, ...l.why, l.ng, l.ok]) expect(t, `${unit.id} ${l.title}`).not.toContain('_');
      }
    }
  });

  it('変数は積でも斜体、点の名前と単位は立体', () => {
    expect(italics('$acx^2 + (ad+bc)x + bd$')).toEqual(['acx', 'ad', 'bc', 'x', 'bd']);
    expect(italics('$b^2 - 4ac$')).toEqual(['b', 'ac']);
    expect(italics('点 $D$ と $A$、$AD = 3$')).toEqual([]);
    expect(italics('$D = b^2 - 4ac$、$D > 0$')).toEqual(['D', 'b', 'ac', 'D']);
    expect(italics('$5 cm$')).toEqual([]);
  });
});

describe('図のラベル', () => {
  const figures: [string, string][] = UNITS.flatMap((u) => [
    ...u.lessons.map((l, i) => [`${u.id} 公式${i}`, l.figure ?? ''] as [string, string]),
    ...u.examples.map((e, i) => [`${u.id} 例題${i}`, e.figure ?? ''] as [string, string]),
    ...u.bank.map((b) => [`${u.id}/${b.id}`, fromBank(u, b).figure ?? ''] as [string, string]),
    ...u.generators.flatMap((g) =>
      Array.from({ length: 100 }, (_, i) => [`${u.id}/${g.id}`, fromGenerator(u, g, `f${i}`).figure ?? ''] as [string, string]),
    ),
  ]);

  it('どのラベルも図の表示範囲に収まる', () => {
    for (const [where, svg] of figures) {
      const box = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg);
      if (!box) continue;
      const [left, , width, height] = box.slice(1).map(Number) as [number, number, number, number];
      for (const m of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)<\/text>/g)) {
        const size = Number(/font-size="(\d+)"/.exec(m[3]!)?.[1] ?? 11);
        const anchor = /text-anchor="(\w+)"/.exec(m[3]!)?.[1] ?? /<g [^>]*text-anchor="(\w+)"/.exec(svg)?.[1] ?? 'start';
        const w = textWidth(m[4]!, size);
        const start = Number(m[1]) - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0);
        expect(start, `${where} ${m[4]}`).toBeGreaterThanOrEqual(left);
        expect(start + w, `${where} ${m[4]}`).toBeLessThanOrEqual(left + width);
        expect(Number(m[2]), `${where} ${m[4]}`).toBeGreaterThan(0);
        expect(Number(m[2]), `${where} ${m[4]}`).toBeLessThanOrEqual(height);
      }
    }
  });
});
