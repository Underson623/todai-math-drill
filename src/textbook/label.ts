import type { DifficultyLevel } from '../engine/types';
import { formatDifficultyStars } from '../engine/mathUtils';

const BANDS: Record<DifficultyLevel, string> = {
  1: '中学基礎',
  2: '中学応用・高校入試標準',
  3: '高校標準',
  4: '高校応用',
  5: '実戦',
};

/** 例: ★★☆☆☆｜中学応用・高校入試標準 */
export const difficultyLabel = (d: DifficultyLevel) => `${formatDifficultyStars(d)}｜${BANDS[d]}`;

/** 例: ★☆☆☆☆〜★★★☆☆｜中学基礎〜高校標準 */
export function difficultyRange(levels: DifficultyLevel[]): string {
  const low = Math.min(...levels) as DifficultyLevel;
  const high = Math.max(...levels) as DifficultyLevel;
  if (low === high) return difficultyLabel(low);
  return `${formatDifficultyStars(low)}〜${formatDifficultyStars(high)}｜${BANDS[low]}〜${BANDS[high]}`;
}
