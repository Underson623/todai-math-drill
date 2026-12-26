import type { DrillModule, ModuleId, PatternSpec, Problem, RoadmapPhaseItem, Rng } from '../types';
import { sqrtRationalizeModule } from './sqrtRationalize';
import { expandFactorModule } from './expandFactor';
import { quadraticEqModule } from './quadraticEq';
import { functionsQuickModule } from './functionsQuick';
import { linearSpeedModule } from './linearSpeed';
import { geometryRatioModule } from './geometryRatio';
import { solidGeometryModule } from './solidGeometry';
import { probabilityBasicModule } from './probabilityBasic';

export const DRILL_MODULES: readonly DrillModule[] = [
  sqrtRationalizeModule,
  expandFactorModule,
  quadraticEqModule,
  functionsQuickModule,
  linearSpeedModule,
  geometryRatioModule,
  solidGeometryModule,
  probabilityBasicModule,
];

export const PHASE0_PRIORITY_MODULE_IDS: readonly ModuleId[] = DRILL_MODULES.filter(
  (m) => m.priority,
).map((m) => m.id);

export const ALL_MODULE_IDS: readonly ModuleId[] = DRILL_MODULES.map((m) => m.id);

export const PHASE1_ROADMAP: readonly RoadmapPhaseItem[] = [
  { id: 'math-1', subject: '数I', topics: '平方完成・2次不等式・三角比の相互関係' },
  { id: 'math-a', subject: '数A', topics: '順列・組合せ・条件付き確率・整数約数' },
  { id: 'math-2', subject: '数II', topics: '剰余の定理・指数対数計算・微分積分の定積分' },
  { id: 'math-b', subject: '数B', topics: '等差等比・Σ計算・漸化式の基本形' },
  { id: 'math-3c', subject: '数IIIC', topics: 'ベクトル内積・複素数平面・極限・置換積分' },
];

export function getModuleById(id: ModuleId): DrillModule {
  const found = DRILL_MODULES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Unknown module id: ${id}`);
  }
  return found;
}

export interface ReviewTarget {
  moduleId: ModuleId;
  patternId: string;
  weight: number;
}

export interface GenerateNextOptions {
  moduleIds: readonly ModuleId[];
  recentSignatures: readonly string[];
  reviewTargets?: readonly ReviewTarget[];
  moduleWeights?: Partial<Record<ModuleId, number>>;
  rng?: Rng;
  /** 指定すると 'moduleId:patternId' が一致するパターンだけを出す */
  patternKeys?: readonly string[];
}

/**
 * Generates the next problem while avoiding recently seen signatures and
 * optionally prioritizing review queue patterns or weak modules.
 */
export function generateNextProblem(options: GenerateNextOptions): Problem {
  const rng = options.rng ?? Math.random;
  const activeIds =
    options.moduleIds.length > 0 ? options.moduleIds : ALL_MODULE_IDS;
  const recentSet = new Set(options.recentSignatures.slice(-12));

  // Build weighted pattern pool
  const weightedPool: { pattern: PatternSpec; weight: number }[] = [];
  const reviewMap = new Map<string, number>();
  for (const rt of options.reviewTargets ?? []) {
    reviewMap.set(`${rt.moduleId}:${rt.patternId}`, rt.weight);
  }

  for (const modId of activeIds) {
    const mod = getModuleById(modId);
    const modWeight = options.moduleWeights?.[modId] ?? 1;
    for (const pat of mod.patterns) {
      if (options.patternKeys?.length && !options.patternKeys.includes(`${modId}:${pat.id}`)) {
        continue;
      }
      const reviewBonus = reviewMap.get(`${modId}:${pat.id}`) ?? 0;
      weightedPool.push({
        pattern: pat,
        weight: Math.max(0.2, modWeight + reviewBonus),
      });
    }
  }

  const pickPattern = (): PatternSpec => {
    const total = weightedPool.reduce((sum, item) => sum + item.weight, 0);
    let r = rng() * total;
    for (const item of weightedPool) {
      r -= item.weight;
      if (r <= 0) return item.pattern;
    }
    return weightedPool[weightedPool.length - 1]!.pattern;
  };

  let fallback: Problem | null = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const pat = pickPattern();
    const prob = pat.generate(rng);
    fallback = prob;
    if (!recentSet.has(prob.signature)) {
      return prob;
    }
  }
  return fallback!;
}
