import type { DifficultyLevel, Rng } from '../engine/types';
import type { Surd } from './surd';

export type Level = 'practice' | 'applied';
export type TbPhase = 'phase0' | 'phase1';

/** 解答欄。すべて JSON として保存できる */
export type Field =
  | { type: 'value'; label: string; answer: Surd; prefix?: string; suffix?: string }
  | { type: 'set'; label: string; answers: Surd[]; prefix?: string }
  | { type: 'ratio'; label: string; answer: number[] }
  | { type: 'expr'; label: string; canonical: string; form: 'expanded' | 'factored'; minLinearFactors?: number }
  | { type: 'choice'; label: string; options: string[]; correct: number };

/** 証明・記述の模範解答と自己採点の観点 */
export interface Proof {
  model: string[];
  checklist: string[];
}

export type Params = Record<string, number>;

export interface Content {
  prompt: string;
  /** インライン SVG。currentColor のみを使い白黒印刷で読めること */
  figure?: string;
  fields: Field[];
  hints: string[];
  solution: string[];
  /** 検算テストが使う問題の元データ */
  params: Params;
  proof?: Proof;
}

export interface Generator {
  id: string;
  title: string;
  level: Level;
  difficulty: DifficultyLevel;
  /** 対応する計算ドリル（'moduleId:patternId'） */
  drill?: string;
  make: (rng: Rng) => Content;
}

export interface BankProblem extends Content {
  id: string;
  title: string;
  level: Level;
  difficulty: DifficultyLevel;
}

export interface Lesson {
  title: string;
  /** 公式の本体 */
  formula: string;
  /** なぜ成り立つか */
  why: string[];
  figure?: string;
  ng: string;
  ok: string;
}

export interface Example {
  title: string;
  difficulty: DifficultyLevel;
  prompt: string;
  figure?: string;
  steps: string[];
}

export interface UnitDef {
  id: string;
  phase: TbPhase;
  order: number;
  title: string;
  summary: string;
  /** 単元から直接飛べる計算ドリル（'moduleId:patternId'） */
  drill: string[];
  lessons: Lesson[];
  examples: Example[];
  generators: Generator[];
  bank: BankProblem[];
}

export interface TbProblem extends Content {
  /** 重複回避用の署名 */
  key: string;
  unitId: string;
  /** 生成器または固定問題の ID（'unitId/xxx'） */
  sourceId: string;
  title: string;
  level: Level;
  difficulty: DifficultyLevel;
  drill?: string;
}
