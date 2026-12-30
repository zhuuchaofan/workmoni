import { weightedPick } from './rng';
import { getTierRank, getTrack } from './tiers';
import type { ConditionSpec, FreeTimeActionId, GameState, StoryEvent } from './types';

export function checkCondition(
  state: GameState,
  cond: ConditionSpec | undefined,
  actionBiasContext: FreeTimeActionId[] = state.actionsTakenThisTurn,
): boolean {
  if (!cond) return true;
  const rank = getTierRank(state.tier);
  const track = getTrack(state.tier);

  if (cond.minAge !== undefined && state.age < cond.minAge) return false;
  if (cond.maxAge !== undefined && state.age > cond.maxAge) return false;
  if (cond.minRank !== undefined && rank < cond.minRank) return false;
  if (cond.maxRank !== undefined && rank > cond.maxRank) return false;
  if (cond.employed !== undefined && state.employed !== cond.employed) return false;
  if (cond.tracks && !cond.tracks.includes(track)) return false;
  if (cond.tiers && !cond.tiers.includes(state.tier)) return false;
  if (cond.requiredFlags && !cond.requiredFlags.every((f) => state.flags.includes(f))) return false;
  if (cond.excludedFlags && cond.excludedFlags.some((f) => state.flags.includes(f))) return false;
  if (cond.macroCycles && !cond.macroCycles.includes(state.macroCycle)) return false;
  if (cond.companyStatuses && !cond.companyStatuses.includes(state.companyStatus)) return false;
  if (cond.minCash !== undefined && state.economy.cash < cond.minCash) return false;
  if (cond.maxCash !== undefined && state.economy.cash > cond.maxCash) return false;
  if (cond.hasMortgage !== undefined && (state.economy.mortgageBalance > 0) !== cond.hasMortgage) return false;
  if (cond.married !== undefined && state.economy.married !== cond.married) return false;
  if (cond.hasChild !== undefined && state.economy.hasChild !== cond.hasChild) return false;
  if (cond.startupActive !== undefined && state.economy.startup.active !== cond.startupActive) return false;
  if (cond.minCompanyMonths !== undefined && state.economy.monthsAtCurrentCompany < cond.minCompanyMonths) return false;
  if (cond.maxCompanyMonths !== undefined && state.economy.monthsAtCurrentCompany > cond.maxCompanyMonths) return false;
  if (cond.minStartupMonths !== undefined && state.economy.startup.monthsRun < cond.minStartupMonths) return false;

  if (cond.minStats) {
    for (const [k, v] of Object.entries(cond.minStats)) {
      if (v !== undefined && (state.stats as Record<string, number>)[k] < v) return false;
    }
  }
  if (cond.maxStats) {
    for (const [k, v] of Object.entries(cond.maxStats)) {
      if (v !== undefined && (state.stats as Record<string, number>)[k] > v) return false;
    }
  }
  if (cond.minHidden) {
    for (const [k, v] of Object.entries(cond.minHidden)) {
      if (v !== undefined && (state.hidden as Record<string, number>)[k] < v) return false;
    }
  }
  if (cond.maxHidden) {
    for (const [k, v] of Object.entries(cond.maxHidden)) {
      if (v !== undefined && (state.hidden as Record<string, number>)[k] > v) return false;
    }
  }
  if (cond.requiredEvidenceTag) {
    const hasTag = state.evidence.some((e) => e.tags.includes(cond.requiredEvidenceTag!));
    if (!hasTag) return false;
  }
  if (cond.requiresBoomerangSeed) {
    if (!state.boomerangSeeds[cond.requiresBoomerangSeed]) return false;
  }
  if (cond.excludedBoomerangResolved) {
    if (state.boomerangResolved[cond.excludedBoomerangResolved]) return false;
  }
  if (cond.npcIdPresent) {
    const npc = state.npcs[cond.npcIdPresent];
    if (!npc) return false;
    if (cond.minNpcAffinity !== undefined && npc.affinity < cond.minNpcAffinity) return false;
    if (cond.maxNpcAffinity !== undefined && npc.affinity > cond.maxNpcAffinity) return false;
  }
  if (cond.actionBias && cond.actionBias.length > 0 && actionBiasContext.length > 0) {
    // actionBias 在条件过滤中仅作加权，不阻断正常触发，确保零死局
    void actionBiasContext;
  }

  return true;
}

export function getVisibleChoices(state: GameState, event: StoryEvent) {
  const visible = event.choices.filter((c) => checkCondition(state, c.visibilityCondition));
  // 极端防御：若因状态异常导致全不可见，保底放回无门槛选项或前 1 项
  if (visible.length === 0) {
    return event.choices.slice(0, 1);
  }
  return visible;
}

function passesCategoryStageGuard(state: GameState, e: StoryEvent): boolean {
  if (e.category === 'onboarding') {
    if (!state.employed) {
      // 待业时只允许显式标记为待业/P0 求职的入职事件
      return e.condition?.employed === false || Boolean(e.condition?.tiers?.includes('P0'));
    }
    // 已入职后：严禁 P0/待业事件；且禁止跳槽后或入职超过 6 个月/创业后回退到应届入职剧情
    if (e.condition?.employed === false || e.condition?.tiers?.includes('P0')) return false;
    if (state.economy.startup.active) return false;
    if (state.counters.companyChanges > 0) return false;
    if (state.economy.monthsAtCurrentCompany > 6) return false;
    return true;
  }
  if (e.category === 'startup') {
    return state.economy.startup.active;
  }
  if (e.category === 'junior' || e.category === 'mid_mgmt' || e.category === 'expert' || e.category === 'executive') {
    if (e.condition?.employed === false) return !state.employed;
    return state.employed && !state.economy.startup.active;
  }
  return true;
}

export function pickNextEvent(state: GameState, events: readonly StoryEvent[]): StoryEvent {
  const eventMap = new Map(events.map((e) => [e.id, e]));

  // 1. 优先处理延迟队列中到期的因果事件
  const dueIndices = state.delayedQueue
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => entry.triggerTurn <= state.turn && eventMap.has(entry.eventId))
    .sort((a, b) => b.entry.priority - a.entry.priority || a.entry.triggerTurn - b.entry.triggerTurn);

  if (dueIndices.length > 0) {
    const chosen = dueIndices[0];
    const targetEvent = eventMap.get(chosen.entry.eventId)!;
    state.delayedQueue.splice(chosen.idx, 1);
    return targetEvent;
  }

  // 2. 筛选未消耗且通过阶段硬守卫的合格候选事件
  const seenSet = new Set(state.seenEvents);
  const recentSet = new Set(state.seenEvents.slice(-10));

  const eligible = events.filter((e) => {
    if (e.once && seenSet.has(e.id)) return false;
    if (!passesCategoryStageGuard(state, e)) return false;
    // 回旋镖镜像事件要求已种下种子且尚未解决
    if (e.boomerangMirrorOf) {
      if (!state.boomerangSeeds[e.boomerangMirrorOf]) return false;
      if (state.boomerangResolved[e.boomerangMirrorOf]) return false;
      // 至少间隔若干年（或创业/高层提前）以形成十年回响感
      const seed = state.boomerangSeeds[e.boomerangMirrorOf];
      const minGapYears = state.economy.startup.active ? 2 : 3;
      if (state.year - seed.year < minGapYears && state.age < 32) return false;
    }
    return checkCondition(state, e.condition);
  });

  // 3. 回旋镖镜像优先权重（确保中后期高频回响）
  const readyMirrors = eligible.filter((e) => Boolean(e.boomerangMirrorOf));
  if (readyMirrors.length > 0 && state.age >= 27) {
    const pickMirror = weightedPick(state.rngState, readyMirrors, (e) => {
      const seed = state.boomerangSeeds[e.boomerangMirrorOf!];
      const gap = seed ? Math.max(1, state.year - seed.year) : 1;
      return (e.weight ?? 10) * (1 + gap * 0.25);
    });
    const triggerChance = state.age >= 32 ? 0.65 : 0.45;
    const roll = weightedPick(pickMirror.state, [true, false], (b) => (b ? triggerChance * 100 : (1 - triggerChance) * 100));
    state.rngState = roll.state;
    if (roll.value) {
      return pickMirror.value;
    }
  }

  // 4. 里程碑事件优先（必须未曾见过，防止死循环重复）
  const milestones = eligible.filter((e) => e.milestone && !seenSet.has(e.id));
  if (milestones.length > 0) {
    const mPick = weightedPick(state.rngState, milestones, (e) => e.weight ?? 15);
    state.rngState = mPick.state;
    return mPick.value;
  }

  // 5. 常规事件池加权抽样：优先排除最近 10 个已触发事件避免短期重复
  const cooledEligible = eligible.filter((e) => !recentSet.has(e.id));
  const lifeFallback = events.filter((e) => !e.once && e.category === 'life' && !recentSet.has(e.id) && checkCondition(state, e.condition));
  const lifeAny = events.filter((e) => !e.once && e.category === 'life' && checkCondition(state, e.condition));

  const pool =
    cooledEligible.length > 0
      ? cooledEligible
      : eligible.length > 0
        ? eligible
        : lifeFallback.length > 0
          ? lifeFallback
          : lifeAny.length > 0
            ? lifeAny
            : events.filter((e) => !e.once && e.category === 'life');
  const finalPool = pool.length > 0 ? pool : [events[0]];

  const chosen = weightedPick(state.rngState, finalPool, (e) => {
    let w = e.weight ?? 10;
    if (e.boomerangMirrorOf) w *= 2.4;
    if (seenSet.has(e.id)) w *= 0.25;
    if (e.condition?.actionBias?.some((a) => state.actionsTakenThisTurn.includes(a))) {
      w *= 2.8;
    }
    return w;
  });
  state.rngState = chosen.state;
  return chosen.value;
}
