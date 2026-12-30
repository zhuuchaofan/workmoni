import { nextFloat } from './rng';
import { getTierBaseSalaryRaise, getTierLabel, getTierRank, pickHigherTier } from './tiers-helper';
import type { CareerTier, CompanyTemplate, GameState } from './types';

export interface PromotionResult {
  promoted: boolean;
  oldTier: CareerTier;
  newTier: CareerTier;
  salaryAfter: number;
  reason: string;
}

/**
 * 综合评估晋升资格与成功率：
 * 能力、管理、人脉、KPI、领导认可、派系、戒备心、承诺兑现度、宏观周期、公司经营状况。
 */
export function evaluatePromotion(
  state: GameState,
  company: CompanyTemplate | undefined,
  preferredTrack: 'management' | 'expert' | 'auto' = 'auto',
): PromotionResult {
  const oldTier = state.tier;
  const rank = getTierRank(oldTier);

  if (!state.employed || oldTier === 'S' || oldTier === 'M5' || oldTier === 'T5' || oldTier === 'P0') {
    return {
      promoted: false,
      oldTier,
      newTier: oldTier,
      salaryAfter: state.economy.monthlyBaseSalary,
      reason: '当前身份不参与常规职级晋升评审。',
    };
  }

  const macroBonus = state.macroCycle === 'boom' ? 12 : state.macroCycle === 'stable' ? 0 : -11;
  const companyBonus =
    state.companyStatus === 'hypergrowth'
      ? 14
      : state.companyStatus === 'healthy'
        ? 6
        : state.companyStatus === 'stagnant'
          ? -5
          : state.companyStatus === 'cost_cutting'
            ? -14
            : -20;

  // 决定目标职级
  let targetTier: CareerTier | null = null;
  if (oldTier === 'P1') targetTier = 'P2';
  else if (oldTier === 'P2') targetTier = 'P3';
  else if (oldTier === 'P3') {
    if (preferredTrack === 'expert') targetTier = 'T3';
    else if (preferredTrack === 'management') targetTier = 'M1';
    else {
      targetTier = state.stats.management >= state.stats.competence - 6 ? 'M1' : 'T3';
    }
  } else if (oldTier === 'M1') targetTier = 'M2';
  else if (oldTier === 'M2') targetTier = 'M3';
  else if (oldTier === 'M3') targetTier = 'M4';
  else if (oldTier === 'M4') targetTier = 'M5';
  else if (oldTier === 'T3') targetTier = 'T4';
  else if (oldTier === 'T4') targetTier = 'T5';

  if (!targetTier) {
    return {
      promoted: false,
      oldTier,
      newTier: oldTier,
      salaryAfter: state.economy.monthlyBaseSalary,
      reason: '你已经在当前序列的顶端，再往上只剩孤独和股东会了。',
    };
  }

  let score = 0;
  let threshold = 60;

  if (oldTier === 'P1') {
    score = state.stats.competence * 0.4 + state.stats.bossApproval * 0.4 + state.kpi * 0.25 + macroBonus * 0.3;
    threshold = 48;
  } else if (oldTier === 'P2') {
    score = state.stats.competence * 0.35 + state.stats.communication * 0.2 + state.stats.bossApproval * 0.25 + state.kpi * 0.28 + macroBonus * 0.6 + companyBonus * 0.5;
    threshold = 66;
  } else if (targetTier === 'M1' || targetTier === 'M2' || targetTier === 'M3' || targetTier === 'M4' || targetTier === 'M5') {
    const mgmtWeight = rank >= 5 ? 0.34 : 0.26;
    const netWeight = rank >= 5 ? 0.24 : 0.16;
    const politicsBonus = state.hidden.faction > 25 ? 10 : state.hidden.faction < -25 ? -14 : 0;
    const suspicionPenalty = state.hidden.bossSuspicion > 60 ? -15 : state.hidden.bossSuspicion > 40 ? -6 : 0;
    const credBonus = (state.hidden.promiseCredibility - 50) * 0.2;
    score =
      state.stats.management * mgmtWeight +
      state.stats.network * netWeight +
      state.stats.competence * 0.16 +
      state.stats.bossApproval * 0.26 +
      state.kpi * 0.22 +
      politicsBonus +
      suspicionPenalty +
      credBonus +
      macroBonus * 0.6 +
      companyBonus * 0.6;
    threshold = targetTier === 'M1' ? 68 : targetTier === 'M2' ? 76 : targetTier === 'M3' ? 84 : targetTier === 'M4' ? 92 : 99;
  } else {
    // 专家线更看重专业硬实力与口碑，政治权重较低
    score =
      state.stats.competence * 0.48 +
      state.stats.peerRep * 0.2 +
      state.stats.communication * 0.1 +
      state.kpi * 0.26 +
      state.stats.bossApproval * 0.14 +
      (company?.preferredTrack === 'expert' ? 8 : 0) +
      macroBonus * 0.4 +
      companyBonus * 0.4;
    threshold = targetTier === 'T3' ? 68 : targetTier === 'T4' ? 78 : 88;
  }

  // 任期加分
  if (state.economy.monthsAtCurrentCompany >= 18) score += 6;
  if (state.economy.monthsAtCurrentCompany >= 36) score += 6;

  // 轻微随机浮沉（岗位编制空缺波动）
  const roll = nextFloat(state.rngState);
  state.rngState = roll.state;
  const jitter = (roll.value - 0.5) * 14;
  const finalScore = score + jitter;

  if (finalScore >= threshold) {
    const raisePct = getTierBaseSalaryRaise(targetTier, state.macroCycle);
    const newSalary = Math.round(state.economy.monthlyBaseSalary * (1 + raisePct));
    state.tier = targetTier;
    state.economy.monthlyBaseSalary = Math.max(state.economy.monthlyBaseSalary + 800, newSalary);
    state.counters.highestTier = pickHigherTier(state.counters.highestTier, targetTier);
    state.hidden.bossSuspicion = Math.max(0, state.hidden.bossSuspicion - 8);
    state.timeline.push({
      year: state.year,
      month: state.month,
      age: state.age,
      category: 'career',
      text: `晋升为 ${targetTier}（${getTierLabel(targetTier)}），月薪调整至 ¥${state.economy.monthlyBaseSalary.toLocaleString()}。`,
    });
    return {
      promoted: true,
      oldTier,
      newTier: targetTier,
      salaryAfter: state.economy.monthlyBaseSalary,
      reason: `评审会全票（其实主要是没找到更便宜的人）通过了你的晋升：${oldTier} → ${targetTier}（${getTierLabel(targetTier)}），月薪调至 ¥${state.economy.monthlyBaseSalary.toLocaleString()}。`,
    };
  }

  // 失败反馈写实扎心
  const failReasons: string[] = [];
  if (state.companyStatus === 'cost_cutting' || state.companyStatus === 'crisis') {
    failReasons.push('今年部门 HC 冻结，名额先给了利润中心');
  } else if (state.hidden.bossSuspicion > 55) {
    failReasons.push('上级认为你“还需要再沉淀一下大局观”');
  } else if (targetTier.startsWith('M') && state.stats.management < 50) {
    failReasons.push('评委觉得你做事还行，但带人还欠缺抓手');
  } else if (targetTier.startsWith('T') && state.stats.competence < 65) {
    failReasons.push('技术答辩里两个底层问题答得不够扎实');
  } else {
    failReasons.push('排在前面的名额只有半个，HR 说“明年重点关注你”');
  }
  return {
    promoted: false,
    oldTier,
    newTier: oldTier,
    salaryAfter: state.economy.monthlyBaseSalary,
    reason: `本轮晋升未通过：${failReasons.join('；')}。`,
  };
}
