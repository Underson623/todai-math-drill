import type { BankProblem, Field, Generator, TbProblem, UnitDef } from './types';
import { makeRng } from './rng';

// units/ にファイルを置くだけで単元が増える（画面の変更は不要）
const loaded = import.meta.glob<{ default: UnitDef }>('./units/*.ts', { eager: true });

export const UNITS: readonly UnitDef[] = Object.values(loaded)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order);

export function getUnit(id: string): UnitDef | undefined {
  return UNITS.find((u) => u.id === id);
}

export function unitIdForDrill(drill: string): string | null {
  return UNITS.find((u) => u.drill.includes(drill))?.id ?? null;
}

export function sourceId(unitId: string, localId: string): string {
  return `${unitId}/${localId}`;
}

/** 選択肢を並べ替えて正解の番号を付け替える。同じシードなら同じ並びになる */
function shuffleChoices(fields: Field[], seed: string): Field[] {
  const rng = makeRng(`${seed}/choices`);
  return fields.map((f) => {
    if (f.type !== 'choice') return f;
    const order = f.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return { ...f, options: order.map((i) => f.options[i]!), correct: order.indexOf(f.correct) };
  });
}

export function fromGenerator(unit: UnitDef, gen: Generator, seed: string): TbProblem {
  const content = gen.make(makeRng(`${unit.id}/${gen.id}/${seed}`));
  return {
    ...content,
    fields: shuffleChoices(content.fields, `${unit.id}/${gen.id}/${seed}`),
    key: `${unit.id}/${gen.id}:${JSON.stringify(content.params)}`,
    unitId: unit.id,
    sourceId: sourceId(unit.id, gen.id),
    title: gen.title,
    level: gen.level,
    difficulty: gen.difficulty,
    drill: gen.drill,
  };
}

export function fromBank(unit: UnitDef, item: BankProblem, seed = ''): TbProblem {
  const { id, ...rest } = item;
  return {
    ...rest,
    fields: shuffleChoices(rest.fields, `${unit.id}/${id}/${seed}`),
    key: `${unit.id}/${id}`,
    unitId: unit.id,
    sourceId: sourceId(unit.id, id),
  };
}

/** 生成器・固定問題の ID から問題を作り直す */
export function problemFromSource(source: string, seed: string): TbProblem | null {
  const [unitId, localId] = source.split('/');
  const unit = unitId ? getUnit(unitId) : undefined;
  if (!unit) return null;
  const gen = unit.generators.find((g) => g.id === localId);
  if (gen) return fromGenerator(unit, gen, seed);
  const item = unit.bank.find((b) => b.id === localId);
  return item ? fromBank(unit, item, seed) : null;
}

/** 練習・応用の次の1問。生成問題と固定問題を混ぜ、直近に出した問題を避ける */
export function nextProblem(
  unit: UnitDef,
  level: 'practice' | 'applied',
  recentKeys: readonly string[],
  seed: string,
): TbProblem {
  const rng = makeRng(seed);
  const pool: (() => TbProblem)[] = [];
  for (const gen of unit.generators.filter((g) => g.level === level)) {
    const make = () => fromGenerator(unit, gen, `${seed}-${rng()}`);
    // 生成問題は固定問題より出やすくする
    pool.push(make, make);
  }
  for (const item of unit.bank.filter((b) => b.level === level)) {
    pool.push(() => fromBank(unit, item, `${seed}-${rng()}`));
  }
  const recent = new Set(recentKeys.slice(-Math.max(1, Math.min(6, pool.length - 1))));
  const lastSource = recentKeys.at(-1)?.split(':')[0];
  let fallback: TbProblem | null = null;
  for (let i = 0; i < 40; i += 1) {
    const p = pool[Math.floor(rng() * pool.length)]!();
    if (recent.has(p.key)) continue;
    fallback = p;
    if (p.sourceId !== lastSource) return p;
  }
  return fallback ?? pool[0]!();
}
