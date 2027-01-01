/** 画面・印刷の表示崩れ（生の記号、字体、図のラベル） */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MathText } from '../../components/MathText';
import { PrintView } from '../../components/textbook/PrintView';
import { plainExponents } from '../../engine/mathUtils';
import { DRILL_MODULES } from '../../engine/modules';
import { createInitialProgress } from '../../storage/progressStore';
import { textWidth } from '../figures';
import { composePrint } from '../print';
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

describe('図形の点の名前', () => {
  const figures = UNITS.flatMap((u) =>
    [
      ...u.lessons.map((l, i) => [`${u.id} 公式${i}`, l.figure ?? ''] as const),
      ...u.examples.map((e, i) => [`${u.id} 例題${i}`, e.figure ?? ''] as const),
      ...u.bank.map((b) => [`${u.id}/${b.id}`, fromBank(u, b).figure ?? ''] as const),
      ...u.generators.flatMap((g) =>
        Array.from({ length: 100 }, (_, i) => [`${u.id}/${g.id}`, fromGenerator(u, g, `v${i}`).figure ?? ''] as const),
      ),
    ],
  );

  it('線や円の上に重ならない', () => {
    const bad = new Map<string, number>();
    for (const [where, svg] of figures) {
      const num = (re: RegExp) => [...svg.matchAll(re)].map((m) => m.slice(1).map(Number));
      const segments = num(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g);
      // 座標平面の曲線と直線は path。折れ線に分けて調べる
      for (const m of svg.matchAll(/<path d="(M[^"]*L[^"]*)"/g)) {
        const pts = [...m[1]!.matchAll(/[ML]\s*([-\d.]+)[ ,]([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])]);
        for (let i = 1; i < pts.length; i++) segments.push([...pts[i - 1]!, ...pts[i]!]);
      }
      const circles = num(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([-\d.]+)" fill="none"/g);
      for (const m of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([A-Z])<\/text>/g)) {
        const anchor = /text-anchor="(\w+)"/.exec(m[3]!)?.[1] ?? 'start';
        const middle = /dominant-baseline="central"/.test(m[3]!);
        // 文字の中心
        const x = Number(m[1]) + (anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0);
        const y = Number(m[2]) - (middle ? 0 : 4);
        let d = Infinity;
        for (const [x1, y1, x2, y2] of segments as [number, number, number, number][]) {
          const len = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
          const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / len));
          d = Math.min(d, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)));
        }
        for (const [cx, cy, r] of circles as [number, number, number][]) d = Math.min(d, Math.abs(Math.hypot(x - cx, y - cy) - r));
        if (d < 5.5) bad.set(`${where} ${m[4]}`, Math.round(d * 10) / 10);
      }
    }
    expect([...bad]).toEqual([]);
  });
});

describe('公式の図の語句ラベル', () => {
  it('線の上に重ならない', () => {
    const bad: string[] = [];
    for (const u of UNITS) {
      u.lessons.forEach((lesson, i) => {
        const svg = lesson.figure ?? '';
        const segments = [...svg.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map((m) => m.slice(1).map(Number));
        for (const m of svg.matchAll(/<path d="(M[^"]*)"/g)) {
          let at = [0, 0];
          for (const c of m[1]!.matchAll(/([MLHV])\s*([-\d.]+)(?:[ ,]([-\d.]+))?/g)) {
            const v = Number(c[2]);
            const to = c[1] === 'H' ? [v, at[1]!] : c[1] === 'V' ? [at[0]!, v] : [v, Number(c[3])];
            if (c[1] !== 'M') segments.push([...at, ...to]);
            at = to;
          }
        }
        for (const m of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]{2,})<\/text>/g)) {
          const size = Number(/font-size="(\d+)"/.exec(m[3]!)?.[1] ?? 11);
          const anchor = /text-anchor="(\w+)"/.exec(m[3]!)?.[1] ?? 'start';
          const w = textWidth(m[4]!, size);
          const left = Number(m[1]) - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0);
          const middle = /dominant-baseline="central"/.test(m[3]!);
          const top = Number(m[2]) - (middle ? size / 2 : size * 0.75);
          const bottom = top + size * 0.8;
          const crossed = (segments as [number, number, number, number][]).some(([x1, y1, x2, y2]) =>
            Array.from({ length: 201 }, (_, k) => [x1 + ((x2 - x1) * k) / 200, y1 + ((y2 - y1) * k) / 200] as const).some(
              ([x, y]) => x > left + 1 && x < left + w - 1 && y > top + 1 && y < bottom - 1,
            ),
          );
          if (crossed) bad.push(`${u.id} 公式${i} ${m[4]}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('頂点の座標ラベル', () => {
  it('放物線との間に余白がある', () => {
    const svg = UNITS.find((u) => u.id === 'math1-quadratic')!.lessons[0]!.figure!;
    const m = /<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>頂点\(2,-1\)<\/text>/.exec(svg)!;
    const anchor = /text-anchor="(\w+)"/.exec(m[3]!)?.[1] ?? 'start';
    // 数字とかっこは実際の字幅が狭いので、表示に近い 10px・0.55 で見積もる
    const width = 2 * 10 + 6 * 5.5;
    const left = Number(m[1]) - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0);
    const top = Number(m[2]) - 8;
    const bottom = Number(m[2]) + 1;
    let gap = Infinity;
    // 放物線は polyline で描いている
    for (const p of svg.matchAll(/<polyline points="([^"]*)"/g)) {
      const pts = p[1]!.split(' ').map((q) => q.split(',').map(Number) as [number, number]);
      for (let i = 1; i < pts.length; i++) {
        for (let k = 0; k <= 20; k++) {
          const x = pts[i - 1]![0] + ((pts[i]![0] - pts[i - 1]![0]) * k) / 20;
          const y = pts[i - 1]![1] + ((pts[i]![1] - pts[i - 1]![1]) * k) / 20;
          gap = Math.min(gap, Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - bottom)));
        }
      }
    }
    expect(gap).toBeGreaterThanOrEqual(2);
  });
});

describe('今日のプリントと翌日先取りの表示', () => {
  it('今日分には曜日と翌日先取りボタンを表示し、先取りバッジは出さない', () => {
    const base = createInitialProgress('light', new Date(2026, 11, 29));
    const todayPrint = composePrint(base, 'weekday', '2026-12-29', 'r1', { createdOn: '2026-12-29' });
    const state = { ...base, textbook: { ...base.textbook, prints: [todayPrint] } };
    const html = renderToStaticMarkup(
      <PrintView
        progress={state}
        today="2026-12-29"
        onBack={() => {}}
        onCreate={() => todayPrint.id}
        onResults={() => {}}
      />,
    );
    const text = html.replace(/<[^>]+>/g, '');
    expect(text).toContain('2026-12-29（火）');
    expect(text).toContain('次の日の分を先取りする（12/30（水）・平日版・比と割合）');
    expect(html).not.toContain('class="pr-advance"');
  });

  it('先取りプリントの紙面ヘッダーには対象日・曜日・先取り・作成日を印字し、今日分へ戻す導線を出す', () => {
    const base = createInitialProgress('light', new Date(2027, 0, 1));
    const advancePrint = composePrint(base, 'holiday', '2027-01-02', 'r2', { createdOn: '2027-01-01' });
    const state = { ...base, textbook: { ...base.textbook, prints: [advancePrint] } };
    const html = renderToStaticMarkup(
      <PrintView
        progress={state}
        today="2027-01-01"
        onBack={() => {}}
        onCreate={() => advancePrint.id}
        onResults={() => {}}
      />,
    );
    const text = html.replace(/<[^>]+>/g, '');
    expect(html).toContain('class="pr-advance">先取り</span>');
    expect(text).toContain('2027-01-02（土）');
    expect(text).toContain('作成日 2027-01-01（金）');
    expect(text).toContain('今日分へ戻す');
    expect(text).toContain('次の日の分を先取りする（1/3（日）・休日版・比と割合）');
  });

  it('プリント画面に全単元の選択プルダウンを出し、教科書の現在の単元を初期選択する', () => {
    const base = createInitialProgress('light', new Date(2026, 11, 30));
    const state = { ...base, textbook: { ...base.textbook, currentUnitId: 'quadratic-eq' } };
    const html = renderToStaticMarkup(
      <PrintView
        progress={state}
        today="2026-12-30"
        onBack={() => {}}
        onCreate={() => ''}
        onSetCurrentUnit={() => {}}
        onResults={() => {}}
      />,
    );
    expect(html).toContain('aria-label="作成する単元"');
    expect(html).toContain('value="quadratic-eq" selected=""');
    expect(html).toContain('4. 2次方程式（現在の単元）');
    for (const unit of UNITS) {
      expect(html, unit.id).toContain(`value="${unit.id}"`);
    }
    expect(html).toContain('前の単元');
    expect(html).toContain('次の単元');
  });

  it('同日・別単元の保存プリントを区別して表示し、選択中単元が紙面と先取りボタンへ反映される', () => {
    const base = createInitialProgress('light', new Date(2026, 11, 30));
    const ratioPrint = composePrint(base, 'weekday', '2026-12-30', 's1', {
      createdOn: '2026-12-30',
      unitId: 'ratio',
    });
    const quadPrint = composePrint(base, 'weekday', '2026-12-30', 's2', {
      createdOn: '2026-12-30',
      unitId: 'quadratic-eq',
    });
    const state = {
      ...base,
      textbook: {
        ...base.textbook,
        currentUnitId: 'quadratic-eq',
        prints: [
          quadPrint,
          { ...ratioPrint, printedAt: '2026-12-30T00:00:00.000Z' },
        ],
      },
    };
    const html = renderToStaticMarkup(
      <PrintView
        progress={state}
        today="2026-12-30"
        onBack={() => {}}
        onCreate={() => quadPrint.id}
        onSetCurrentUnit={() => {}}
        onResults={() => {}}
      />,
    );
    const text = html.replace(/<[^>]+>/g, '');
    expect(text).toContain('Math Sprint 今日のプリント｜2次方程式');
    expect(text).toContain('2026-12-30（水） 平日版｜2次方程式');
    expect(text).toContain('2026-12-30（水） 平日版｜比と割合（印刷済み）');
    expect(text).toContain('次の日の分を先取りする（12/31（木）・平日版・2次方程式）');
  });
});
