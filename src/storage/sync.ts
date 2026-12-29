/**
 * 端末間の記録の書き出しと統合。
 * 解答数は端末ごとの値を持ち寄って合計するので、同じファイルを何度読んでも増えない。
 */
import type { Level } from '../textbook/types';
import { addDays, emptyUnitStat, MAX_PRINTS, MAX_REVIEWS, parseTextbookState } from '../textbook/state';
import type { PrintRecord, ReviewEntry, UnitStat } from '../textbook/state';
import type { ModuleStat, PatternMissRecord, PersistedProgress, ReviewQueueItem } from './progressStore';

export interface DeviceSnapshot {
  updatedAt: string;
  totalAnswered: number;
  totalCorrect: number;
  todayDate: string;
  todayAnswered: number;
  streakDays: number;
  lastStudyDate: string | null;
  bestSprint10Ms: number | null;
  moduleStats: Record<string, ModuleStat>;
  patternMisses: Record<string, PatternMissRecord>;
  unitStats: Record<string, UnitStat>;
  /** 以下は後から追加した項目。以前の書き出しには無い */
  solvedPatterns?: string[];
  printLog?: Record<string, PrintLogEntry>;
}

/** プリントの結果を1問数えた記録 */
export interface PrintLogEntry {
  unitId: string;
  level: Level;
  correct: boolean;
  date: string;
  at: string;
}

/** 約1年分。古いものから捨てる */
const MAX_PRINT_LOG = 4000;

export function trimPrintLog(log: Record<string, PrintLogEntry>): Record<string, PrintLogEntry> {
  const list = Object.entries(log);
  if (list.length <= MAX_PRINT_LOG) return log;
  return Object.fromEntries(list.sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, MAX_PRINT_LOG));
}

export const parseSolved = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string'))] : [];

export function parsePrintLog(raw: unknown): Record<string, PrintLogEntry> {
  const out: Record<string, PrintLogEntry> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [key, e] of Object.entries(raw as Record<string, PrintLogEntry>)) {
    const ok =
      e &&
      typeof e.unitId === 'string' &&
      (e.level === 'practice' || e.level === 'applied') &&
      typeof e.correct === 'boolean' &&
      typeof e.date === 'string' &&
      typeof e.at === 'string';
    if (ok) out[key] = e;
  }
  return out;
}

export const EXPORT_APP = 'math-sprint';
export const EXPORT_FORMAT = 1;

export function newDeviceId(): string {
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function parseSnapshot(raw: unknown): DeviceSnapshot | null {
  if (!isObj(raw)) return null;
  const { totalAnswered, totalCorrect, todayAnswered, streakDays } = raw;
  if (![totalAnswered, totalCorrect, todayAnswered, streakDays].every(isCount)) return null;
  if (!isObj(raw.moduleStats) || !isObj(raw.patternMisses) || !isObj(raw.unitStats)) return null;
  const moduleStats: Record<string, ModuleStat> = {};
  for (const [k, s] of Object.entries(raw.moduleStats)) {
    if (!isObj(s) || !isCount(s.attempts) || !isCount(s.correct) || !isCount(s.totalTimeMs)) return null;
    moduleStats[k] = { attempts: s.attempts, correct: s.correct, totalTimeMs: s.totalTimeMs };
  }
  const patternMisses: Record<string, PatternMissRecord> = {};
  for (const [k, m] of Object.entries(raw.patternMisses)) {
    if (!isObj(m) || !isCount(m.misses) || typeof m.patternLabel !== 'string') return null;
    patternMisses[k] = m as unknown as PatternMissRecord;
  }
  return {
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    totalAnswered: totalAnswered as number,
    totalCorrect: totalCorrect as number,
    todayDate: typeof raw.todayDate === 'string' ? raw.todayDate : '',
    todayAnswered: todayAnswered as number,
    streakDays: streakDays as number,
    lastStudyDate: typeof raw.lastStudyDate === 'string' ? raw.lastStudyDate : null,
    bestSprint10Ms: isCount(raw.bestSprint10Ms) && raw.bestSprint10Ms > 0 ? raw.bestSprint10Ms : null,
    moduleStats,
    patternMisses,
    unitStats: parseTextbookState({ unitStats: raw.unitStats }).unitStats,
    solvedPatterns: parseSolved(raw.solvedPatterns),
    printLog: parsePrintLog(raw.printLog),
  };
}

export function parsePeers(raw: unknown): Record<string, DeviceSnapshot> {
  const out: Record<string, DeviceSnapshot> = {};
  if (!isObj(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    const snap = parseSnapshot(value);
    if (snap) out[id] = snap;
  }
  return out;
}

function ownSnapshot(state: PersistedProgress, updatedAt: string): DeviceSnapshot {
  return {
    updatedAt,
    totalAnswered: state.totalAnswered,
    totalCorrect: state.totalCorrect,
    todayDate: state.todayDate,
    todayAnswered: state.todayAnswered,
    streakDays: state.streakDays,
    lastStudyDate: state.lastStudyDate,
    bestSprint10Ms: state.bestSprint10Ms,
    moduleStats: state.moduleStats,
    patternMisses: state.patternMisses,
    unitStats: state.textbook.unitStats,
    solvedPatterns: state.solvedPatterns,
    printLog: state.printLog,
  };
}

/** 同じプリントの同じ問題を複数の端末で数えた分。最後に入力した1回を残して返す */
function duplicates(all: DeviceSnapshot[]): { snap: DeviceSnapshot; entry: PrintLogEntry }[] {
  const latest = new Map<string, { snap: DeviceSnapshot; entry: PrintLogEntry }>();
  const extra: { snap: DeviceSnapshot; entry: PrintLogEntry }[] = [];
  for (const snap of all) {
    for (const [key, entry] of Object.entries(snap.printLog ?? {})) {
      const prev = latest.get(key);
      if (!prev) latest.set(key, { snap, entry });
      else if (entry.at > prev.entry.at) {
        extra.push(prev);
        latest.set(key, { snap, entry });
      } else extra.push({ snap, entry });
    }
  }
  return extra;
}

/** 各端末の「連続した学習日の区間」をつなげて、最新の区間の日数を数える */
function combinedStreak(list: DeviceSnapshot[]): { streakDays: number; lastStudyDate: string | null } {
  const spans = list
    .filter((s) => s.lastStudyDate && s.streakDays > 0)
    .map((s) => ({ from: addDays(s.lastStudyDate!, 1 - s.streakDays), to: s.lastStudyDate! }))
    .sort((a, b) => b.to.localeCompare(a.to));
  const latest = spans[0];
  if (!latest) return { streakDays: 0, lastStudyDate: null };
  let from = latest.from;
  for (const span of spans) {
    if (span.to >= addDays(from, -1) && span.from < from) from = span.from;
  }
  let days = 1;
  while (addDays(from, days - 1) < latest.to) days += 1;
  return { streakDays: days, lastStudyDate: latest.to };
}

/** 画面表示と進捗サマリー用に、全端末ぶんを合計した見え方を作る（保存はしない） */
export function combineProgress(state: PersistedProgress): PersistedProgress {
  const peers = Object.values(state.peers);
  if (peers.length === 0) return state;
  const all = [ownSnapshot(state, ''), ...peers];
  const sum = (f: (s: DeviceSnapshot) => number) => all.reduce((n, s) => n + f(s), 0);

  const moduleStats = { ...state.moduleStats };
  for (const id of Object.keys(moduleStats) as (keyof typeof moduleStats)[]) {
    moduleStats[id] = {
      attempts: sum((s) => s.moduleStats[id]?.attempts ?? 0),
      correct: sum((s) => s.moduleStats[id]?.correct ?? 0),
      totalTimeMs: sum((s) => s.moduleStats[id]?.totalTimeMs ?? 0),
    };
  }

  const patternMisses: Record<string, PatternMissRecord> = {};
  const unitStats: Record<string, UnitStat> = {};
  for (const snap of all) {
    for (const [key, miss] of Object.entries(snap.patternMisses)) {
      // 他端末の未知の単元は画面で扱えないので除く
      if (!(miss.moduleId in moduleStats)) continue;
      const prev = patternMisses[key];
      patternMisses[key] = prev
        ? {
            ...prev,
            misses: prev.misses + miss.misses,
            lastMissedAt: prev.lastMissedAt > miss.lastMissedAt ? prev.lastMissedAt : miss.lastMissedAt,
          }
        : { ...miss };
    }
    for (const [id, s] of Object.entries(snap.unitStats)) {
      const prev = unitStats[id] ?? emptyUnitStat();
      unitStats[id] = {
        lessonSeen: prev.lessonSeen || s.lessonSeen,
        examplesDone: [...new Set([...(prev.examplesDone ?? []), ...(s.examplesDone ?? [])])],
        practiceAttempts: prev.practiceAttempts + s.practiceAttempts,
        practiceCorrect: prev.practiceCorrect + s.practiceCorrect,
        appliedAttempts: prev.appliedAttempts + s.appliedAttempts,
        appliedCorrect: prev.appliedCorrect + s.appliedCorrect,
      };
    }
  }

  const extra = duplicates(all);
  for (const { entry } of extra) {
    const s = unitStats[entry.unitId];
    if (!s) continue;
    const attempts = entry.level === 'practice' ? 'practiceAttempts' : 'appliedAttempts';
    const correct = entry.level === 'practice' ? 'practiceCorrect' : 'appliedCorrect';
    s[attempts] = Math.max(0, s[attempts] - 1);
    if (entry.correct) s[correct] = Math.max(0, s[correct] - 1);
  }
  const extraToday = extra.filter(
    ({ snap, entry }) => entry.date === state.todayDate && snap.todayDate === state.todayDate,
  ).length;

  const bests = all.map((s) => s.bestSprint10Ms).filter((v): v is number => v !== null);
  return {
    ...state,
    totalAnswered: Math.max(0, sum((s) => s.totalAnswered) - extra.length),
    totalCorrect: Math.max(0, sum((s) => s.totalCorrect) - extra.filter((d) => d.entry.correct).length),
    todayAnswered: Math.max(
      0,
      sum((s) => (s.todayDate === state.todayDate ? s.todayAnswered : 0)) - extraToday,
    ),
    solvedPatterns: [...new Set(all.flatMap((s) => s.solvedPatterns ?? []))],
    ...combinedStreak(all),
    bestSprint10Ms: bests.length ? Math.min(...bests) : null,
    moduleStats,
    patternMisses,
    textbook: { ...state.textbook, unitStats },
  };
}

export function buildExport(state: PersistedProgress, now: Date = new Date()): string {
  const { reviews, resolved, prints, currentUnitId } = state.textbook;
  return JSON.stringify({
    app: EXPORT_APP,
    format: EXPORT_FORMAT,
    exportedAt: now.toISOString(),
    devices: { ...state.peers, [state.deviceId]: ownSnapshot(state, now.toISOString()) },
    reviewQueue: state.reviewQueue,
    textbook: { reviews, resolved, prints, currentUnitId },
  });
}

export const queueKey = (i: ReviewQueueItem) => `${i.moduleId}:${i.patternId}:${i.signature}`;

function mergeQueue(
  a: ReviewQueueItem[],
  b: ReviewQueueItem[],
  resolved: Record<string, string>,
): ReviewQueueItem[] {
  const map = new Map<string, ReviewQueueItem>();
  for (const item of [...a, ...b]) {
    const key = queueKey(item);
    const prev = map.get(key);
    if (!prev || item.addedAt > prev.addedAt) map.set(key, item);
  }
  return [...map.entries()]
    .filter(([key, item]) => !(resolved[key] && resolved[key]! >= item.addedAt))
    .map(([, item]) => item)
    .sort((x, y) => y.addedAt.localeCompare(x.addedAt))
    .slice(0, 60);
}

/** 新しい方を採る。どちらかにプリント以外の理由があれば、プリントだけの予定とはみなさない */
function mergeOrigins(newer: ReviewEntry, older: ReviewEntry): ReviewEntry {
  if (!newer.printOrigins || newer.done || older.done) return newer;
  const { printOrigins, ...rest } = newer;
  return older.printOrigins
    ? { ...rest, printOrigins: [...new Set([...printOrigins, ...older.printOrigins])] }
    : rest;
}

/**
 * 統合すると後の入力（正解）で上書きされる誤答を調べ、
 * その誤答だけが理由で入った予定かどうかを返す
 */
function overriddenBy(snapshots: DeviceSnapshot[]): (r: ReviewEntry) => boolean {
  const latest = new Map<string, PrintLogEntry>();
  for (const snap of snapshots) {
    for (const [key, entry] of Object.entries(snap.printLog ?? {})) {
      const prev = latest.get(key);
      if (!prev || entry.at > prev.at) latest.set(key, entry);
    }
  }
  return (r) =>
    Array.isArray(r.printOrigins) &&
    r.printOrigins.length > 0 &&
    r.printOrigins.every((key) => latest.get(key)?.correct === true);
}

function mergeReviews(a: ReviewEntry[], b: ReviewEntry[]): ReviewEntry[] {
  const map = new Map<string, ReviewEntry>();
  for (const r of [...a, ...b]) {
    const prev = map.get(r.key);
    if (!prev) {
      map.set(r.key, r);
      continue;
    }
    const [newer, older] = (r.updated ?? '') > (prev.updated ?? '') ? [r, prev] : [prev, r];
    map.set(r.key, mergeOrigins(newer, older));
  }
  return [...map.values()]
    .sort((x, y) => (y.updated ?? '').localeCompare(x.updated ?? ''))
    .slice(0, MAX_REVIEWS);
}

function mergePrints(a: PrintRecord[], b: PrintRecord[]): PrintRecord[] {
  const map = new Map<string, PrintRecord>(a.map((p) => [p.id, p]));
  for (const remote of b) {
    const local = map.get(remote.id);
    if (!local) {
      map.set(remote.id, remote);
      continue;
    }
    const enteredOn = [local.enteredOn, remote.enteredOn].filter(Boolean).sort().at(-1);
    const printedAt = [local.printedAt, remote.printedAt].filter(Boolean).sort().at(-1);
    const createdOn = local.createdOn ?? remote.createdOn;
    map.set(remote.id, {
      ...local,
      ...(createdOn ? { createdOn } : {}),
      ...(printedAt ? { printedAt } : {}),
      ...(enteredOn ? { enteredOn } : {}),
      // 両方に結果があるときは、後から入力した方を採る
      items: local.items.map((item) => {
        const other = remote.items.find((i) => i.id === item.id);
        const take =
          other && other.result !== null && (item.result === null || (other.at ?? '') > (item.at ?? ''));
        return take ? { ...item, result: other.result, ...(other.at ? { at: other.at } : {}) } : item;
      }),
    });
  }
  return [...map.values()].sort((x, y) => y.id.localeCompare(x.id)).slice(0, MAX_PRINTS);
}

export type ImportResult =
  | { ok: true; state: PersistedProgress; message: string }
  | { ok: false; message: string };

const BROKEN = 'ファイルを読み取れませんでした。記録は変更していません';

/** 書き出しファイルを現在の記録へ統合する。壊れたファイルは何も変えない */
export function importData(state: PersistedProgress, text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: BROKEN };
  }
  if (!isObj(data) || data.app !== EXPORT_APP || data.format !== EXPORT_FORMAT) {
    return { ok: false, message: 'Math Sprint の書き出しファイルではありません。記録は変更していません' };
  }
  const { devices, reviewQueue, textbook } = data;
  if (!isObj(devices) || !Array.isArray(reviewQueue) || !isObj(textbook)) {
    return { ok: false, message: BROKEN };
  }
  const queueOk = reviewQueue.every(
    (i) =>
      isObj(i) &&
      ['moduleId', 'patternId', 'signature', 'patternLabel', 'addedAt'].every((k) => typeof i[k] === 'string') &&
      (i.moduleId as string) in state.moduleStats,
  );
  if (!queueOk || !Array.isArray(textbook.reviews) || !Array.isArray(textbook.prints)) {
    return { ok: false, message: BROKEN };
  }
  const peers = { ...state.peers };
  for (const [id, raw] of Object.entries(devices)) {
    const snap = parseSnapshot(raw);
    if (!snap) return { ok: false, message: BROKEN };
    if (id === state.deviceId) continue;
    const prev = peers[id];
    const newer =
      !prev ||
      snap.totalAnswered > prev.totalAnswered ||
      (snap.totalAnswered === prev.totalAnswered && snap.updatedAt > prev.updatedAt);
    if (newer) peers[id] = snap;
  }
  const remote = parseTextbookState(textbook);
  const overridden = overriddenBy([ownSnapshot(state, ''), ...Object.values(peers)]);
  const kept = (list: ReviewEntry[]) => list.filter((r) => !overridden(r));
  const resolved = { ...state.textbook.resolved };
  for (const [k, v] of Object.entries(remote.resolved)) {
    if (!resolved[k] || v > resolved[k]!) resolved[k] = v;
  }
  return {
    ok: true,
    message: '記録を統合しました',
    state: {
      ...state,
      peers,
      reviewQueue: mergeQueue(state.reviewQueue, reviewQueue as ReviewQueueItem[], resolved),
      textbook: {
        ...state.textbook,
        resolved,
        reviews: mergeReviews(kept(state.textbook.reviews), kept(remote.reviews)),
        prints: mergePrints(state.textbook.prints, remote.prints),
        currentUnitId: state.textbook.currentUnitId ?? remote.currentUnitId,
      },
    },
  };
}
