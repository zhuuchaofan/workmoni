import type { CareerTier, CareerTrack } from './types';

/**
 * 显式数值职级映射表。
 * 严禁在全工程任何地方用字符串比较职级（例如 'P3' >= 'M3' 在 ASCII 中为 true 是经典 Bug）。
 */
export const TIER_RANK: Record<CareerTier, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
  M1: 4,
  T3: 4,
  M2: 5,
  T4: 5,
  S: 5,
  M3: 6,
  T5: 6,
  M4: 7,
  M5: 8,
};

export const TIER_LABELS: Record<CareerTier, string> = {
  P0: '应届毕业生',
  P1: '试用期员工',
  P2: '正式员工',
  P3: '资深员工',
  M1: '小组长',
  M2: '部门经理',
  M3: '部门总监',
  M4: '副总裁 VP',
  M5: 'CEO',
  T3: '技术专家',
  T4: '首席架构师',
  T5: '行业首席专家',
  S: '创业创始人',
};

export const TIER_BASE_SALARY_RANGE: Record<CareerTier, [number, number]> = {
  P0: [0, 0],
  P1: [7500, 12000],
  P2: [9500, 16000],
  P3: [15000, 26000],
  M1: [22000, 34000],
  T3: [24000, 38000],
  M2: [32000, 48000],
  T4: [36000, 56000],
  S: [12000, 30000],
  M3: [48000, 75000],
  T5: [55000, 88000],
  M4: [80000, 130000],
  M5: [130000, 220000],
};

export function getTierRank(tier: CareerTier): number {
  return TIER_RANK[tier];
}

export function getTierLabel(tier: CareerTier): string {
  return TIER_LABELS[tier];
}

export function getTrack(tier: CareerTier): CareerTrack {
  if (tier === 'S') return 'startup';
  if (tier.startsWith('M')) return 'management';
  if (tier.startsWith('T')) return 'expert';
  return 'ic';
}

export function compareTier(a: CareerTier, b: CareerTier): number {
  return TIER_RANK[a] - TIER_RANK[b];
}

export function isAtLeastTier(current: CareerTier, target: CareerTier): boolean {
  return TIER_RANK[current] >= TIER_RANK[target];
}

export function isAtLeastRank(current: CareerTier, minRank: number): boolean {
  return TIER_RANK[current] >= minRank;
}

export function pickHigherTier(a: CareerTier, b: CareerTier): CareerTier {
  return TIER_RANK[a] >= TIER_RANK[b] ? a : b;
}

export function getNextTierCandidates(tier: CareerTier): CareerTier[] {
  switch (tier) {
    case 'P0':
      return ['P1'];
    case 'P1':
      return ['P2'];
    case 'P2':
      return ['P3'];
    case 'P3':
      return ['M1', 'T3'];
    case 'M1':
      return ['M2'];
    case 'M2':
      return ['M3'];
    case 'M3':
      return ['M4'];
    case 'M4':
      return ['M5'];
    case 'M5':
      return [];
    case 'T3':
      return ['T4'];
    case 'T4':
      return ['T5'];
    case 'T5':
      return [];
    case 'S':
      return [];
  }
}

export function getStepMonthsForTier(tier: CareerTier): number {
  const rank = TIER_RANK[tier];
  if (rank <= 0) return 0; // P0 求职期按天推进
  if (rank === 1) return 1; // P1 试用期每月一回合
  if (rank <= 3) return 3; // P2-P3 季度推进
  if (rank <= 5) return 4; // M1-M2 / T3-T4 / S 四个月一回合
  return 6; // M3-M5 / T5 半年度战役
}
