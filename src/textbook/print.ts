/** 今日のプリントの出題を組み立てる */
import type { PersistedProgress } from '../storage/progressStore';
import { DRILL_MODULES } from '../engine/modules';
import { fromGenerator, fromBank, getUnit, problemFromSource, unitIdForDrill, UNITS } from './registry';
import { makeRng } from './rng';
import { dueReviews, unitRank } from './state';
import type { PrintItem, PrintRecord, ReviewEntry } from './state';
import type { Level, TbProblem, UnitDef } from './types';

export type Variant = 'weekday' | 'holiday';
export type Role = 'review' | 'weak' | 'practice' | 'applied' | 'proof';

export const MAX_ADVANCE_DAYS = 14;

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'] as const;

export const PRINT_PLAN = {
  weekday: { practice: 6, applied: 1, review: 2, weak: 1, pages: 4, minutes: '25〜30分' },
  holiday: { practice: 8, applied: 4, review: 4, weak: 2, pages: 6, minutes: '45〜55分' },
} as const;

function parseDateParts(date: string): [number, number, number] {
  const [y = 2000, m = 1, d = 1] = date.split('-').map(Number);
  return [y, m, d];
}

/** YYYY-MM-DD の曜日番号（0:日〜6:土）。UTC で計算してタイムゾーンずれを避ける */
export function weekdayOfDate(date: string): number {
  const [y, m, d] = parseDateParts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function weekdayLabel(date: string): string {
  return WEEKDAYS_JA[weekdayOfDate(date)]!;
}

/** 対象日の曜日から平日版・休日版を決める */
export function defaultVariantForDate(date: string): Variant {
  const day = weekdayOfDate(date);
  return day === 0 || day === 6 ? 'holiday' : 'weekday';
}

/** 例: 2026-12-30（水） */
export function formatDateWithWeekday(date: string): string {
  return `${date}（${weekdayLabel(date)}）`;
}

/** 例: 12/30（水） */
export function shortDateWithWeekday(date: string): string {
  const [, m, d] = parseDateParts(date);
  return `${m}/${d}（${weekdayLabel(date)}）`;
}

/** 2つの YYYY-MM-DD の日数差（to - from） */
export function diffDays(from: string, to: string): number {
  const [fy, fm, fd] = parseDateParts(from);
  const [ty, tm, td] = parseDateParts(to);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** 作成日より先の日付を対象にしたプリントか判定する */
export function isAdvancePrint(print: Pick<PrintRecord, 'date' | 'createdOn'>, today: string): boolean {
  return print.createdOn ? print.date > print.createdOn : print.date > today;
}

/** 現在の単元。指定がなければ、まだ定着していない最初の単元 */
export function currentUnit(state: PersistedProgress): UnitDef {
  const chosen = state.textbook.currentUnitId ? getUnit(state.textbook.currentUnitId) : undefined;
  return chosen ?? UNITS.find((u) => unitRank(state.textbook.unitStats[u.id]) !== '定着') ?? UNITS[0]!;
}

/**
 * 解いた記録のある単元。教科書の解答と、計算ドリルで解いたパターンから読み取る。
 * パターンを記録する前の履歴は、誤答の記録と、単元が1つに決まる分野だけを使う
 */
export function learnedUnitIds(state: PersistedProgress): Set<string> {
  const out = new Set<string>();
  for (const [id, s] of Object.entries(state.textbook.unitStats)) {
    if (s.practiceAttempts + s.appliedAttempts > 0) out.add(id);
  }
  const addDrill = (drill: string) => {
    const unit = unitIdForDrill(drill);
    if (unit) out.add(unit);
  };
  [...state.solvedPatterns, ...Object.keys(state.patternMisses)].forEach(addDrill);
  // 復習予定は解いて間違えた記録。端末間の統合でも残る
  for (const r of state.textbook.reviews) {
    if (r.key.startsWith('drill:')) addDrill(r.sourceId);
    else if (r.unitId) out.add(r.unitId);
  }
  for (const module of DRILL_MODULES) {
    if (!state.moduleStats[module.id]?.attempts) continue;
    const units = new Set(module.patterns.map((p) => unitIdForDrill(`${module.id}:${p.id}`)));
    const [only] = units;
    if (units.size === 1 && only) out.add(only);
  }
  return out;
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

/** 単元の問題を、型が偏らないように順に作る。avoid との重複は可能なら避け、used とは重複させない */
function supply(
  unit: UnitDef,
  level: Level,
  seed: string,
  used: Set<string>,
  wantProof = false,
  avoid?: ReadonlySet<string>,
) {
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
    let fallback: TbProblem | null = null;
    for (let tries = 0; tries < makers.length * 6 && makers.length; tries += 1) {
      const p = makers[n % makers.length]!(n);
      n += 1;
      if (used.has(p.key) || isProof(p) !== wantProof) continue;
      if (!avoid?.has(p.key)) {
        used.add(p.key);
        return p;
      }
      if (!fallback) fallback = p;
    }
    if (fallback) {
      used.add(fallback.key);
      return fallback;
    }
    return null;
  };
}

export interface ComposePrintOptions {
  /** 作成したローカル日付（YYYY-MM-DD）。先取り判定に使う */
  createdOn?: string;
  /** 優先的に重複を避ける問題の key（未指定時は保存済みプリントから集める） */
  avoidKeys?: ReadonlySet<string>;
  /** 作成する単元の ID（未指定時は現在の単元を使う） */
  unitId?: string;
}

function recentProblemKeys(prints: PrintRecord[]): Set<string> {
  const keys = new Set<string>();
  for (const print of prints) {
    for (const item of print.items) keys.add(item.problem.key);
  }
  return keys;
}

/** 同じ日付・同じ単元以外の未採点プリントにすでに入っている復習キーを集める */
function pendingReviewKeysInOtherPrints(prints: PrintRecord[], date: string, unitId: string): Set<string> {
  const keys = new Set<string>();
  for (const print of prints) {
    if (print.date === date && print.unitId === unitId) continue;
    for (const item of print.items) {
      if (item.reviewKey && item.result === null) keys.add(item.reviewKey);
    }
  }
  return keys;
}

export function composePrint(
  state: PersistedProgress,
  variant: Variant,
  date: string,
  seed: string,
  options?: ComposePrintOptions,
): PrintRecord {
  const plan = PRINT_PLAN[variant];
  const requested = options?.unitId ? getUnit(options.unitId) : undefined;
  const unit = requested ?? currentUnit(state);
  const used = new Set<string>();
  const avoid = options?.avoidKeys ?? recentProblemKeys(state.textbook.prints);
  const pendingOtherReviews = pendingReviewKeysInOtherPrints(state.textbook.prints, date, unit.id);
  // 日付・版・単元をシードへ混ぜ、同じ乱数文字列でも日付や単元ごとに別の出題になるようにする
  const baseSeed = `${date}/${variant}/${unit.id}/${seed}`;
  const items: PrintItem[] = [];
  const add = (role: Role, problem: TbProblem | null, reviewKey?: string) => {
    if (problem) {
      const id = `${role}-${items.length + 1}`;
      items.push({ id, problem, result: null, ...(reviewKey ? { reviewKey } : {}) });
    }
    return !!problem;
  };

  // 混ぜてよいのは、解いた記録のある単元と現在の単元だけ
  const allowed = learnedUnitIds(state).add(unit.id);

  // 復習期限: 別の日付の未採点プリントと重ならない予定を先に選ぶ。記述問題は STEP 3 の形でしか出せないので除く
  const due = dueReviews(state.textbook.reviews, date);
  const orderedDue = [
    ...due.filter((e) => !pendingOtherReviews.has(e.key)),
    ...due.filter((e) => pendingOtherReviews.has(e.key)),
  ];
  let reviews = 0;
  for (const entry of orderedDue) {
    if (reviews >= plan.review) break;
    let chosen: TbProblem | null = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const candidate = fromReview(entry, `${baseSeed}-review-${reviews}-${attempt}`);
      if (!candidate || isProof(candidate) || used.has(candidate.key) || !allowed.has(candidate.unitId)) continue;
      if (!avoid.has(candidate.key)) {
        chosen = candidate;
        break;
      }
      if (!chosen) chosen = candidate;
    }
    if (!chosen) continue;
    used.add(chosen.key);
    add('review', chosen, entry.key);
    reviews += 1;
  }

  let weak = 0;
  for (const source of weakSources(state)) {
    if (weak >= plan.weak) break;
    const target = getUnit(source.unitId)!;
    if (!allowed.has(target.id)) continue;
    let chosen: TbProblem | null = null;
    if (source.drill) {
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const candidate = fromDrill(source.drill, `${baseSeed}-weak-${weak}-${attempt}`);
        if (!candidate || isProof(candidate) || used.has(candidate.key) || !allowed.has(candidate.unitId)) continue;
        if (!avoid.has(candidate.key)) {
          chosen = candidate;
          break;
        }
        if (!chosen) chosen = candidate;
      }
    } else {
      const candidate = supply(target, 'practice', `${baseSeed}-weak`, used, false, avoid)();
      if (candidate && !isProof(candidate) && allowed.has(candidate.unitId)) chosen = candidate;
    }
    if (!chosen) continue;
    used.add(chosen.key);
    add('weak', chosen);
    weak += 1;
  }

  const practice = supply(unit, 'practice', baseSeed, used, false, avoid);
  while (items.length < plan.practice) if (!add('practice', practice())) break;

  // 演習: 現在の単元が中心。休日版の後半は、解いたことのある単元を混ぜる
  const applied = supply(unit, 'applied', baseSeed, used, false, avoid);
  const own = variant === 'holiday' ? 2 : plan.applied;
  let appliedCount = 0;
  while (appliedCount < own && add('applied', applied())) appliedCount += 1;
  const rng = makeRng(`${baseSeed}/mix`);
  const others = UNITS.filter((u) => u.id !== unit.id && allowed.has(u.id))
    .map((u) => ({ u, order: rng() }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.u);
  for (const u of others) {
    if (appliedCount >= plan.applied) break;
    if (add('applied', supply(u, 'applied', baseSeed, used, false, avoid)())) appliedCount += 1;
  }
  // 足りない分は現在の単元の別の問題で埋める（記述だけの単元は練習問題を使う）
  while (appliedCount < plan.applied && add('applied', applied() ?? practice())) appliedCount += 1;

  // 証明・記述: 現在の単元、次に解いたことのある単元。どちらにもなければ現在の単元の問題を記述形式で出す
  const algebra = getUnit('algebra-proof')!;
  const proofUnits = [unit, ...[algebra, ...others].filter((u) => allowed.has(u.id))];
  const proofProblem = () => {
    for (const target of proofUnits) {
      const p =
        supply(target, 'applied', baseSeed, used, true, avoid)() ??
        supply(target, 'practice', baseSeed, used, true, avoid)();
      if (p) return p;
    }
    return applied() ?? practice();
  };
  add('proof', proofProblem());

  return {
    id: `${date}-${variant}-${unit.id}-${seed}`,
    date,
    ...(options?.createdOn ? { createdOn: options.createdOn } : {}),
    variant,
    unitId: unit.id,
    items,
  };
}

export const roleOf = (item: PrintItem) => item.id.split('-')[0] as Role;
