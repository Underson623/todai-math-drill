export type ModuleId =
  | 'sqrt-rationalize'
  | 'expand-factor'
  | 'quadratic-eq'
  | 'functions-quick'
  | 'linear-speed'
  | 'geometry-ratio'
  | 'solid-geometry'
  | 'probability-basic';

export type PhaseId = 'phase0' | 'phase1';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type Rng = () => number;

export interface RadicalValue {
  /** Numerator integer coefficient (can be negative or 0) */
  num: number;
  /** Square-free positive integer under radical (1 means no radical) */
  rad: number;
  /** Positive integer denominator (1 means integer/non-fraction) */
  den: number;
}

export type ExpectedAnswer =
  | { kind: 'radical'; value: RadicalValue }
  | { kind: 'two-roots'; values: [RadicalValue, RadicalValue] }
  | { kind: 'pair'; values: [RadicalValue, RadicalValue] }
  | { kind: 'range'; values: [RadicalValue, RadicalValue] }
  | { kind: 'ratio'; values: [number, number] }
  | {
      kind: 'expression';
      canonical: string;
      form: 'expanded' | 'factored';
      minLinearFactors?: number;
      expectedCoeffGcd?: number;
    };

export type KeypadMode = 'numeric' | 'radical' | 'roots' | 'expression';

export interface Problem {
  /** Stable signature used to avoid consecutive duplicates */
  signature: string;
  moduleId: ModuleId;
  patternId: string;
  patternLabel: string;
  difficulty: DifficultyLevel;
  /** Question text supporting inline `$...$` math markup and `\n` line breaks */
  prompt: string;
  expected: ExpectedAnswer;
  /** Math markup string shown as the official answer */
  answerDisplay: string;
  /** Two-slot input labels when expected requires 2 slots */
  slotLabels?: [string, string];
  /** Separator shown between 2 input slots */
  slotSeparator?: string;
  /** Short guidance under the input area */
  inputHint?: string;
  keypadMode: KeypadMode;
  expressionVars?: ('x' | 'y')[];
  /** One-line shortest solution technique shown on mistake */
  technique: string;
}

export interface PatternSpec {
  id: string;
  label: string;
  difficulty: DifficultyLevel;
  generate: (rng: Rng) => Problem;
}

export interface DrillModule {
  id: ModuleId;
  phase: PhaseId;
  title: string;
  shortTitle: string;
  description: string;
  priority: boolean;
  patterns: PatternSpec[];
}

export interface RoadmapPhaseItem {
  id: string;
  subject: string;
  topics: string;
}
