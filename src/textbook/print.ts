/** 今日のプリントの出題を組み立てる */
import type { PersistedProgress } from '../storage/progressStore';
import { fromGenerator, fromBank, getUnit, problemFromSource, UNITS } from './registry';
import { makeRng } from './rng';
import { dueReviews, unitRank } from './state';
import type { PrintItem, PrintRecord, ReviewEntry } from './state';
import type { Level, TbProblem, UnitDef } from './types';

export type Variant = 'weekday' | 'holiday';
export type Role = 'review' | 'weak' | 'practice' | 'applied' | 'proof';

export const PRINT_PLAN = {
  weekday: { practice: 6, applied: 1, review: 2, weak: 1, pages: 4, minutes: '25〜30分' },
  holiday: { practice: 8, applied: 4, review: 4, weak: 2, pages: 6, minutes: '45〜55分' },
} as const;

/** 現在の単元。指定がなければ、まだ定着していない最初の単元 */
export function currentUnit(state: PersistedProgress): UnitDef {
  const chosen = state.textbook.currentUnitId ? getUnit(state.textbook.currentUnitId) : undefined;
  return chosen ?? UNITS.find((u) => unitRank(state.textbook.unitStats[u.id]) !== '定着') ?? UNITS[0]!;
}

/** 苦手: 教科書の正答率が低い単元と、ドリルの誤答が多いパターン */
export function weakSources(state: PersistedProgress): { unitId: string; drill?: string }[] {
  const out: { unitId: string; drill?: string; score: number }[] = [];
  for (const unit of UNITS) {
    const s = state.textbook.unitStats[unit.id];
    if (!s) continue;
    const attempts = s.practiceAttempts + s.appliedAttempts;
    const acc = attempts ? (s.practiceCorrect + s.appliedCorrect) / attempts : 1;
    if (attempts >= 3 && acc < 0.7) out.push({ unitId: unit.id, score: 1 - acc + 1 });
  }
  for (const miss of Object.values(state.patternMisses)) {
    const drill = `${miss.moduleId}:${miss.patternId}`;
    const unit = UNITS.find((u) => u.drill.includes(drill));
    if (unit) out.push({ unitId: unit.id, drill, score: Math.min(miss.misses, 5) / 5 });
  }
  return out.sort((a, b) => b.score - a.score);
}

function fromDrill(drill: string, seed: string): TbProblem | null {
  const rng = makeRng(seed);
  for (const unit of UNITS) {
    const gens = unit.generators.filter((g) => g.drill === drill);
    if (gens.length) return fromGenerator(unit, gens[Math.floor(rng() * gens.length)]!, seed);
  }
  const unit = UNITS.find((u) => u.drill.includes(drill));
  if (!unit) return null;
  const gens = unit.generators.filter((g) => g.level === 'practice');
  return fromGenerator(unit, gens[Math.floor(rng() * gens.length)]!, seed);
}

function fromReview(entry: ReviewEntry, seed: string): TbProblem | null {
  return entry.key.startsWith('drill:')
    ? fromDrill(entry.sourceId, seed)
    : problemFromSource(entry.sourceId, seed);
}

const isProof = (p: TbProblem) => !!p.proof;

/** 単元の問題を、型が偏らないように順に作る。used と重複しないものを返す */
function supply(unit: UnitDef, level: Level, seed: string, used: Set<string>, wantProof = false) {
  const rng = makeRng(`${seed}/${unit.id}/${level}/${wantProof}`);
  const makers = [
    ...unit.generators
      .filter((g) => g.level === level)
      .map((g) => (n: number) => fromGenerator(unit, g, `${seed}-${n}`)),
    ...unit.bank.filter((b) => b.level === level).map((b) => () => fromBank(unit, b, seed)),
  ]
    .map((make) => ({ make, order: rng() }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.make);
  let n = 0;
  return (): TbProblem | null => {
    for (let tries = 0; tries < makers.length * 6 && makers.length; tries += 1) {
      const p = makers[n % makers.length]!(n);
      n += 1;
      if (used.has(p.key) || isProof(p) !== wantProof) continue;
      used.add(p.key);
      return p;
    }
    return null;
  };
}

export function composePrint(
  state: PersistedProgress,
  variant: Variant,
  date: string,
  seed: string,
): PrintRecord {
  const plan = PRINT_PLAN[variant];
  const unit = currentUnit(state);
  const used = new Set<string>();
  const items: PrintItem[] = [];
  const add = (role: Role, problem: TbProblem | null, reviewKey?: string) => {
    if (problem) {
      const id = `${role}-${items.length + 1}`;
      items.push({ id, problem, result: null, ...(reviewKey ? { reviewKey } : {}) });
    }
    return !!problem;
  };

  // 復習期限: 記述問題は STEP 3 の形でしか出せないので除く
  let reviews = 0;
  for (const entry of dueReviews(state.textbook.reviews, date)) {
    if (reviews >= plan.review) break;
    const p = fromReview(entry, `${seed}-review-${reviews}`);
    if (!p || isProof(p) || used.has(p.key)) continue;
    used.add(p.key);
    add('review', p, entry.key);
    reviews += 1;
  }

  let weak = 0;
  for (const source of weakSources(state)) {
    if (weak >= plan.weak) break;
    const target = getUnit(source.unitId)!;
    const p = source.drill
      ? fromDrill(source.drill, `${seed}-weak-${weak}`)
      : supply(target, 'practice', `${seed}-weak`, used)();
    if (!p || isProof(p)) continue;
    used.add(p.key);
    add('weak', p);
    weak += 1;
  }

  const practice = supply(unit, 'practice', seed, used);
  while (items.length < plan.practice) if (!add('practice', practice())) break;

  // 演習: 現在の単元が中心。休日版の後半と不足分は、学習した単元を混ぜる
  const applied = supply(unit, 'applied', seed, used);
  const own = variant === 'holiday' ? 2 : plan.applied;
  let appliedCount = 0;
  while (appliedCount < own && add('applied', applied())) appliedCount += 1;
  const rng = makeRng(`${seed}/mix`);
  const others = UNITS.filter((u) => u.id !== unit.id)
    .map((u) => ({
      u,
      // 解いたことのある単元、次に現在より前の単元を先にする
      order: (state.textbook.unitStats[u.id] ? 0 : u.order < unit.order ? 1 : 2) + rng(),
    }))
    .sort((a, b) => a.order - b.order);
  for (const { u } of others) {
    if (appliedCount >= plan.applied) break;
    if (add('applied', supply(u, 'applied', seed, used)())) appliedCount += 1;
  }

  // 証明・記述は現在の単元にあればそこから、なければ文字式の論証から
  const proofUnits = [unit, getUnit('algebra-proof')!];
  for (const target of proofUnits) {
    const p =
      supply(target, 'applied', seed, used, true)() ?? supply(target, 'practice', seed, used, true)();
    if (add('proof', p)) break;
  }

  return { id: `${date}-${variant}-${seed}`, date, variant, unitId: unit.id, items };
}

export const roleOf = (item: PrintItem) => item.id.split('-')[0] as Role;
