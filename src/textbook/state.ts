import type { Level, TbProblem } from './types';

/** 誤答の復習予定。3日後と14日後の2回解き直せたら消える */
export interface ReviewEntry {
  /** 'tb:<sourceId>' または 'drill:<moduleId>:<patternId>' */
  key: string;
  /** 教科書の問題なら生成器・固定問題の ID、ドリルなら 'moduleId:patternId' */
  sourceId: string;
  unitId: string | null;
  label: string;
  missedOn: string;
  stage: 0 | 1;
  due: string;
  /** 2回解き直せた。端末間の統合で復活しないよう記録は残す */
  done?: boolean;
  /** 最後に変化した時刻（統合では新しい方を採る） */
  updated: string;
  /** この予定がプリントの誤答だけで入った場合の解答（printLog のキー）。ほかの理由があれば持たない */
  printOrigins?: string[];
}

export interface UnitStat {
  /** 公式ページを開いた */
  lessonSeen?: boolean;
  /** 最後の行まで開いた例題の番号 */
  examplesDone?: number[];
  practiceAttempts: number;
  practiceCorrect: number;
  appliedAttempts: number;
  appliedCorrect: number;
}

export interface PrintItem {
  id: string;
  problem: TbProblem;
  /** 紙で解いた結果。null は未入力 */
  result: boolean | null;
  /** 結果を入力した時刻（端末間で食い違うときは新しい方を採る） */
  at?: string;
  /** 復習として出した予定のキー。紙の結果はこの予定へ反映する */
  reviewKey?: string;
}

export interface PrintRecord {
  id: string;
  date: string;
  /** 作成したローカル日付。date より前なら先取りとして扱う */
  createdOn?: string;
  /** 最後に印刷を開いた時刻 */
  printedAt?: string;
  /** 最後に結果を入力した日 */
  enteredOn?: string;
  variant: 'weekday' | 'holiday';
  unitId: string;
  /** 印刷する例題・解説の単元（問題はスナップショットで保存する） */
  items: PrintItem[];
}

export interface TextbookState {
  /** ドリル復習キューから消した署名と時刻（統合で復活させない） */
  resolved: Record<string, string>;
  unitStats: Record<string, UnitStat>;
  reviews: ReviewEntry[];
  currentUnitId: string | null;
  prints: PrintRecord[];
  homeTab: 'drill' | 'textbook';
}

export const MAX_PRINTS = 10;
export const MAX_REVIEWS = 300;

export function createTextbookState(): TextbookState {
  return { unitStats: {}, reviews: [], currentUnitId: null, prints: [], homeTab: 'drill', resolved: {} };
}

export const emptyUnitStat = (): UnitStat => ({
  practiceAttempts: 0,
  practiceCorrect: 0,
  appliedAttempts: 0,
  appliedCorrect: 0,
});

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(y!, m! - 1, d! + days);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}

export interface ReviewSource {
  key: string;
  sourceId: string;
  unitId: string | null;
  label: string;
}

/**
 * 解答1件を復習予定へ反映する。
 * 誤答は3日後から数え直し、期限以降の正答で14日後へ進め、2回目で消す。
 */
export function applyReview(
  reviews: ReviewEntry[],
  source: ReviewSource,
  correct: boolean,
  today: string,
  updated: string = new Date().toISOString(),
  /** 紙のプリントの誤答なら、その printLog のキー */
  printKey?: string,
): ReviewEntry[] {
  const existing = reviews.find((r) => r.key === source.key);
  const others = reviews.filter((r) => r.key !== source.key);
  if (!correct) {
    const { key, sourceId, unitId, label } = source;
    const active = existing?.done ? undefined : existing;
    const printOrigins =
      printKey && (!active || active.printOrigins)
        ? [...new Set([...(active?.printOrigins ?? []), printKey])]
        : undefined;
    return [
      {
        ...{ key, sourceId, unitId, label, missedOn: today, stage: 0 as const, due: addDays(today, 3), updated },
        ...(printOrigins ? { printOrigins } : {}),
      },
      ...others,
    ].slice(0, MAX_REVIEWS);
  }
  if (!existing || existing.done || today < existing.due) return reviews;
  if (existing.stage === 1) return [...others, { ...existing, done: true, updated }];
  const second = addDays(existing.missedOn, 14);
  return [
    ...others,
    { ...existing, stage: 1 as const, due: second > today ? second : addDays(today, 1), updated },
  ];
}

export function dueReviews(reviews: ReviewEntry[], today: string): ReviewEntry[] {
  return reviews.filter((r) => !r.done && r.due <= today).sort((a, b) => a.due.localeCompare(b.due));
}

export function bumpUnitStat(
  stats: Record<string, UnitStat>,
  unitId: string,
  level: Level,
  correct: boolean,
): Record<string, UnitStat> {
  const prev = stats[unitId] ?? emptyUnitStat();
  const next = { ...prev };
  if (level === 'practice') {
    next.practiceAttempts += 1;
    next.practiceCorrect += correct ? 1 : 0;
  } else {
    next.appliedAttempts += 1;
    next.appliedCorrect += correct ? 1 : 0;
  }
  return { ...stats, [unitId]: next };
}

export type UnitRank = '未着手' | '学習中' | '定着';

const practiceDone = (s: UnitStat) =>
  s.practiceAttempts >= 5 && s.practiceCorrect / s.practiceAttempts >= 0.8;
export const appliedDone = (s: UnitStat | undefined) => !!s && s.appliedCorrect >= 2;

export function unitRank(stat: UnitStat | undefined): UnitRank {
  if (!stat || stat.practiceAttempts + stat.appliedAttempts === 0) return '未着手';
  return practiceDone(stat) && appliedDone(stat) ? '定着' : '学習中';
}

/** 公式 → 例題 → 練習 → 応用 のどこまで進んだか */
export function unitStage(stat: UnitStat | undefined): '未着手' | '公式' | '例題' | '練習' | '応用' {
  if (!stat) return '未着手';
  if (stat.appliedAttempts > 0) return '応用';
  if (stat.practiceAttempts > 0) return '練習';
  if (stat.examplesDone?.length) return '例題';
  return stat.lessonSeen ? '公式' : '未着手';
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const strings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');

function validPrint(p: unknown): boolean {
  if (!isObj(p) || !Array.isArray(p.items)) return false;
  if (![p.id, p.date, p.variant, p.unitId].every((v) => typeof v === 'string')) return false;
  if (p.createdOn !== undefined && typeof p.createdOn !== 'string') return false;
  if (p.printedAt !== undefined && typeof p.printedAt !== 'string') return false;
  if (p.enteredOn !== undefined && typeof p.enteredOn !== 'string') return false;
  return p.items.every((item) => {
    if (!isObj(item) || typeof item.id !== 'string' || !isObj(item.problem)) return false;
    const q = item.problem;
    const texts = [q.key, q.unitId, q.sourceId, q.title, q.level, q.prompt];
    if (!texts.every((v) => typeof v === 'string')) return false;
    if (![1, 2, 3, 4, 5].includes(q.difficulty as number)) return false;
    if (q.proof !== undefined) {
      if (!isObj(q.proof) || !strings(q.proof.model) || !strings(q.proof.checklist)) return false;
    }
    return strings(q.hints) && strings(q.solution) && Array.isArray(q.fields) && q.fields.every(isObj);
  });
}

/** 保存データを安全に読み込む。壊れた要素は捨てて残りを生かす */
export function parseTextbookState(raw: unknown): TextbookState {
  const state = createTextbookState();
  if (!isObj(raw)) return state;
  if (isObj(raw.unitStats)) {
    for (const [id, s] of Object.entries(raw.unitStats)) {
      if (!isObj(s)) continue;
      state.unitStats[id] = {
        lessonSeen: s.lessonSeen === true,
        examplesDone: Array.isArray(s.examplesDone)
          ? s.examplesDone.filter((n): n is number => typeof n === 'number')
          : [],
        practiceAttempts: num(s.practiceAttempts),
        practiceCorrect: num(s.practiceCorrect),
        appliedAttempts: num(s.appliedAttempts),
        appliedCorrect: num(s.appliedCorrect),
      };
    }
  }
  if (Array.isArray(raw.reviews)) {
    state.reviews = (raw.reviews as ReviewEntry[])
      .filter(
        (r) =>
          isObj(r) &&
          [r.key, r.sourceId, r.label, r.missedOn, r.due].every((v) => typeof v === 'string'),
      )
      .slice(0, MAX_REVIEWS);
  }
  if (Array.isArray(raw.prints)) {
    state.prints = (raw.prints as PrintRecord[])
      .filter(validPrint)
      .slice(0, MAX_PRINTS);
  }
  if (isObj(raw.resolved)) {
    for (const [k, v] of Object.entries(raw.resolved)) {
      if (typeof v === 'string') state.resolved[k] = v;
    }
  }
  if (typeof raw.currentUnitId === 'string') state.currentUnitId = raw.currentUnitId;
  if (raw.homeTab === 'textbook') state.homeTab = 'textbook';
  return state;
}
