import { getTierRank } from './tiers';
import type { GameState, HiddenStatKey, HiddenStats, VisibleStatKey, VisibleStats } from './types';

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampVisibleStats(stats: VisibleStats): void {
  (Object.keys(stats) as VisibleStatKey[]).forEach((k) => {
    stats[k] = Math.round(clamp(stats[k], 0, 100));
  });
}

export function clampHiddenStats(hidden: HiddenStats): void {
  (Object.keys(hidden) as HiddenStatKey[]).forEach((k) => {
    if (k === 'faction') {
      hidden[k] = Math.round(clamp(hidden[k], -100, 100));
    } else {
      hidden[k] = Math.round(clamp(hidden[k], 0, 100));
    }
  });
}

export function applyVisibleDelta(stats: VisibleStats, delta?: Partial<VisibleStats>): void {
  if (!delta) return;
  (Object.keys(delta) as VisibleStatKey[]).forEach((k) => {
    const d = delta[k];
    if (typeof d === 'number' && Number.isFinite(d)) {
      stats[k] = Math.round(clamp(stats[k] + d, 0, 100));
    }
  });
}

export function applyHiddenDelta(hidden: HiddenStats, delta?: Partial<HiddenStats>): void {
  if (!delta) return;
  (Object.keys(delta) as HiddenStatKey[]).forEach((k) => {
    const d = delta[k];
    if (typeof d === 'number' && Number.isFinite(d)) {
      const min = k === 'faction' ? -100 : 0;
      hidden[k] = Math.round(clamp(hidden[k] + d, min, 100));
    }
  });
}

/**
 * 依据当前状态重算隐藏派生指标（背锅概率、可替代性、领导戒备心、职场威慑力）。
 * 所有数值绝不直接暴露给玩家，只在事件权重、晋升、裁员反制与延迟反噬中起作用。
 */
export function recomputeDerivedHiddenMetrics(state: GameState): void {
  const rank = getTierRank(state.tier);
  const evidencePower = state.evidence.reduce((sum, item) => sum + item.power, 0);

  // 职场威慑力由证据储备、职级、人脉共同抬升
  const baseDeterrence = Math.min(45, Math.round(evidencePower * 0.45)) + rank * 4 + Math.round(state.stats.network * 0.12);
  state.hidden.deterrence = Math.round(clamp(state.hidden.deterrence * 0.5 + baseDeterrence * 0.5, 0, 100));

  // 可替代性：年龄 >= 35 且仍停留在 P2/P3 时明显上升；高专业/管理能力降低可替代性
  const skillShield = (state.stats.competence * 0.42 + state.stats.management * 0.25 + state.stats.network * 0.15) * 0.85;
  const agePenalty = state.age >= 35 && rank <= 3 ? (state.age - 33) * 4.5 : state.age >= 40 && rank <= 5 ? (state.age - 38) * 3 : 0;
  const macroPenalty = state.macroCycle === 'winter' ? 12 : 0;
  const replaceTarget = clamp(65 - skillShield + agePenalty + macroPenalty, 5, 98);
  state.hidden.replaceability = Math.round(state.hidden.replaceability * 0.65 + replaceTarget * 0.35);

  // 领导戒备心：能力远超领导认可、私下高频接触猎头、或处于强派系对立时推高
  const threatGap = Math.max(0, state.stats.competence - state.stats.bossApproval - 10);
  const headhunterHeat = state.flags.includes('contacted_headhunter_recently') ? 10 : 0;
  const factionRisk = state.hidden.faction < -25 ? Math.abs(state.hidden.faction + 25) * 0.25 : 0;
  const suspicionTarget = clamp(18 + threatGap * 0.65 + headhunterHeat + factionRisk - state.stats.bossApproval * 0.15, 0, 95);
  state.hidden.bossSuspicion = Math.round(state.hidden.bossSuspicion * 0.4 + suspicionTarget * 0.6);

  // 背锅概率：高被利用程度 + 低威慑力 + 高戒备心 + 公司危机
  const companyCrisisBonus = state.companyStatus === 'crisis' ? 16 : state.companyStatus === 'cost_cutting' ? 10 : 0;
  const scapegoatTarget = clamp(
    state.hidden.exploitation * 0.58 +
      state.hidden.bossSuspicion * 0.35 +
      companyCrisisBonus -
      state.hidden.deterrence * 0.35 -
      state.stats.peerRep * 0.08,
    5,
    96,
  );
  state.hidden.scapegoatRisk = Math.round(state.hidden.scapegoatRisk * 0.4 + scapegoatTarget * 0.6);

  // 下属忠诚度向承诺兑现度和同事口碑靠拢（仅中高层明显作用）
  if (rank >= 4) {
    const loyaltyTarget = clamp(
      state.hidden.promiseCredibility * 0.45 + state.stats.peerRep * 0.35 + (state.hidden.morality - 40) * 0.3,
      5,
      98,
    );
    state.hidden.subordinateLoyalty = Math.round(state.hidden.subordinateLoyalty * 0.75 + loyaltyTarget * 0.25);
  }

  clampVisibleStats(state.stats);
  clampHiddenStats(state.hidden);
}
