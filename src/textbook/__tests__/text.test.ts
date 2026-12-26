import { describe, expect, it } from 'vitest';
import { fromBank, fromGenerator, UNITS } from '../registry';
import type { TbProblem } from '../types';

const COMMANDS = new Set([
  'frac', 'sqrt', 'leqq', 'le', 'geqq', 'ge', 'pm', 'angle', 'circ', 'times', 'pi',
  'ldots', 'cdots', 'Box', 'Leftrightarrow', 'div', 'alpha', 'beta',
]);

const problemTexts = (p: TbProblem) => [
  p.prompt,
  ...p.hints,
  ...p.solution,
  ...(p.proof?.model ?? []),
  ...(p.proof?.checklist ?? []),
  ...p.fields.flatMap((f) => [f.label, ...(f.type === 'choice' ? f.options : [])]),
];

function allTexts(): [string, string][] {
  const out: [string, string][] = [];
  for (const unit of UNITS) {
    const add = (where: string, texts: string[]) =>
      texts.forEach((t) => out.push([`${unit.id} ${where}`, t]));
    for (const l of unit.lessons) {
      add(l.title, [l.title, l.formula, ...l.why, l.ok]);
      add(`${l.title} NG`, [l.ng]);
    }
    for (const e of unit.examples) add(e.title, [e.prompt, ...e.steps]);
    for (const b of unit.bank) add(b.id, problemTexts(fromBank(unit, b)));
    for (const g of unit.generators) {
      for (let i = 0; i < 150; i += 1) add(g.id, problemTexts(fromGenerator(unit, g, `x${i}`)));
    }
  }
  return out;
}

/** 数値だけの式を計算する。文字や未対応の記号があれば null */
function evaluate(tex: string): number | null {
  let s = tex
    .replace(/\\ /g, '')
    .replace(/\\times/g, '*')
    .replace(/\\div|÷/g, '/')
    .replace(/×/g, '*')
    .replace(/[\s,]/g, (c) => (c === ',' ? ',' : ''));
  for (let i = 0; i < 6; i += 1) {
    s = s
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')
      .replace(/\\sqrt\{([^{}]*)\}/g, 'R($1)')
      .replace(/\^\{([^{}]*)\}/g, '^($1)');
  }
  s = s.replace(/\^/g, '**').replace(/(\d|\))(?=[R(])/g, '$1*');
  if (!/^[\d+\-*/().R]+$/.test(s) || !/\d/.test(s)) return null;
  // (-3)**2 はそのまま、-3**2 は -(3**2) と解釈する
  s = s.replace(/(^|[+\-*/(])-(\d+)\*\*(\d+)/g, '$1-($2**$3)');
  try {
    const v = new Function('R', `return ${s};`)(Math.sqrt) as number;
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

describe('教科書の文章', () => {
  const texts = allTexts();

  it('$ と括弧が対応し、表示できる記号だけを使う', { timeout: 30000 }, () => {
    for (const [where, text] of texts) {
      expect((text.match(/\$/g) ?? []).length % 2, `${where}: ${text}`).toBe(0);
      expect(text, where).not.toMatch(/NaN|undefined|Infinity|\[object|\+ -|- -(?!\d)/);
      text.split('$').forEach((seg, i) => {
        if (i % 2 === 0) {
          expect(seg, `${where}: 数式の外の命令 ${text}`).not.toMatch(/\\[a-zA-Z]|\^/);
          return;
        }
        for (const m of seg.matchAll(/\\([a-zA-Z]+)/g)) {
          expect(COMMANDS.has(m[1]!), `${where}: \\${m[1]} in ${text}`).toBe(true);
        }
        const bare = seg.replace(/\\[{}]/g, '');
        expect(bare.split('{').length, `${where}: ${text}`).toBe(bare.split('}').length);
      });
    }
  });

  it('数値だけの等式は両辺が一致する', () => {
    let checked = 0;
    for (const [where, text] of texts) {
      // 誤りの例（NG）は対象外
      if (where.endsWith(' NG')) continue;
      text.split('$').forEach((seg, i) => {
        if (i % 2 === 0 || !seg.includes('=')) return;
        const sides = seg.split('=').map((s) => evaluate(s.replace(/\\circ/g, '').replace(/\^$/, '')));
        for (let k = 1; k < sides.length; k += 1) {
          const a = sides[k - 1];
          const b = sides[k];
          if (a === null || b === null || a === undefined || b === undefined) continue;
          checked += 1;
          expect(a, `${where}: ${seg}`).toBeCloseTo(b, 6);
        }
      });
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('計算の確かめ方そのものが誤りを検出する', () => {
    expect(evaluate('2^2 + 3 \\times 4')).toBe(16);
    expect(evaluate('\\frac{1}{2} \\times \\sqrt{16}')).toBe(2);
    expect(evaluate('x + 1')).toBeNull();
  });
});
