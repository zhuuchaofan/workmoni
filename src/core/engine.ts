import { ACTION_SPEC_MAP, ACTION_SPECS, dealTurnActions } from './actions';
import { applyMonthlyInvestmentReturns, calculateMonthlyPayroll, calculateMortgagePayment, calculateSeverance, getNetWorth, getSpecialDeduction, sanitizeMoney } from './economy';
import { buildEndingReport } from './endings';
import { createEvidenceFromDraft, resolveDisputeWithEvidence } from './evidence';
import { applyHiddenDelta, applyVisibleDelta, clamp, recomputeDerivedHiddenMetrics } from './hiddenStats';
import { addNpcMemory, evolveNpcsForTurn, initNpcStates } from './npcEngine';
import { evaluatePromotion } from './promotion';
import { nextFloat, normalizeSeed, pick } from './rng';
import { getVisibleChoices, pickNextEvent } from './storyletScheduler';
import { getStepMonthsForTier, getTierLabel, getTierRank, pickHigherTier } from './tiers';
import type {
  AchievementDef,
  BoomerangPairDef,
  CompanyTemplate,
  EndingDef,
  FreeTimeActionId,
  GameState,
  JobOffer,
  NpcTemplate,
  PlayerProfile,
  StoryEvent,
  VisibleStats,
} from './types';

export interface GameDataset {
  companies: readonly CompanyTemplate[];
  npcs: readonly NpcTemplate[];
  boomerangs: readonly BoomerangPairDef[];
  events: readonly StoryEvent[];
  endings: readonly EndingDef[];
  achievements: readonly AchievementDef[];
}

export const FREE_TIME_ACTIONS = ACTION_SPECS;
export const ACTION_MAP = ACTION_SPEC_MAP;
export { dealTurnActions };

function getInitialStats(profile: PlayerProfile): VisibleStats {
  const base: VisibleStats = {
    competence: 42,
    communication: 40,
    management: 24,
    network: 22,
    bossApproval: 45,
    peerRep: 50,
    health: 86,
    sanity: 82,
    family: 74,
    happiness: 64,
  };
  if (profile.major === 'cs') { base.competence += 10; base.communication -= 4; }
  if (profile.major === 'finance') { base.communication += 6; base.network += 6; }
  if (profile.major === 'design') { base.competence += 6; base.sanity -= 2; }
  if (profile.major === 'media') { base.communication += 10; base.competence -= 3; }
  if (profile.major === 'mgmt') { base.management += 10; base.communication += 5; }
  if (profile.major === 'mech') { base.competence += 8; base.health += 4; }

  if (profile.personality === 'pragmatic') { base.competence += 4; base.sanity += 4; }
  if (profile.personality === 'idealistic') { base.happiness += 6; base.sanity += 2; base.bossApproval -= 4; }
  if (profile.personality === 'ambitious') { base.management += 6; base.network += 5; base.health -= 4; }
  if (profile.personality === 'cautious') { base.communication += 2; base.sanity += 4; }
  if (profile.personality === 'slacker') { base.health += 6; base.happiness += 8; base.bossApproval -= 6; }
  return base;
}

export function createInitialGameState(
  profile: PlayerProfile,
  dataset: GameDataset,
  seed: number = Date.now(),
): GameState {
  const normalizedSeed = normalizeSeed(seed);
  const startCompany = dataset.companies[0];
  const initCash =
    profile.familyBackground === 'middle_class'
      ? 16268
      : profile.familyBackground === 'working_class'
        ? 6268
        : profile.familyBackground === 'debt_family'
          ? 3268
          : 3268; // 默认致敬开场短信 3,268.00 元

  const stats = getInitialStats(profile);
  const state: GameState = {
    schemaVersion: 2,
    rngState: normalizedSeed,
    initialSeed: normalizedSeed,
    profile,
    year: 2024,
    month: 6,
    day: 18,
    age: 22,
    turn: 1,
    phase: 'event', // 开局直接进入第一场毕业/面试引导事件
    actionPointsMax: 2,
    actionPointsLeft: 2,
    actionsTakenThisTurn: [],
    availableActions: [],
    lastTurnActions: [],
    rerollActionsLeft: 1,
    forcedOvertimePenalty: false,
    macroCycle: 'stable',
    companyId: startCompany.id,
    companyName: startCompany.name,
    companyStatus: 'healthy',
    employed: false,
    tier: 'P0',
    kpi: 60,
    stats,
    hidden: {
      scapegoatRisk: 22,
      replaceability: 55,
      bossSuspicion: 10,
      faction: 0,
      exploitation: 20,
      morality: profile.personality === 'idealistic' ? 78 : profile.personality === 'ambitious' ? 52 : 66,
      ambition: profile.personality === 'ambitious' ? 78 : profile.personality === 'slacker' ? 28 : 52,
      deterrence: 10,
      subordinateLoyalty: 50,
      promiseCredibility: 68,
    },
    flags: profile.familyBackground === 'debt_family' ? ['flag_family_debt'] : [],
    seenEvents: ['ev_onb_01_first_interview'],
    delayedQueue: [],
    currentEventId: 'ev_onb_01_first_interview',
    pendingOutcome: null,
    lastActionFeedback: null,
    evidence: [],
    npcs: initNpcStates(dataset.npcs, dataset.companies),
    boomerangSeeds: {},
    boomerangResolved: {},
    economy: {
      cash: initCash,
      safeInvest: 0,
      stockInvest: 0,
      stockCostBasis: 0,
      housing: 'partition',
      rentMonthly: 1850,
      mortgageBalance: 0,
      mortgageMonthly: 0,
      mortgageMonthsLeft: 0,
      carLoanBalance: 0,
      carLoanMonthly: 0,
      carLoanMonthsLeft: 0,
      married: false,
      hasChild: false,
      childAgeMonths: 0,
      parentsNeedCare: profile.familyBackground === 'debt_family',
      housingFundTotal: 0,
      totalIncome: 0,
      totalTaxPaid: 0,
      monthlyBaseSalary: 0,
      lastJobChangeYear: 2024,
      monthsAtCurrentCompany: 0,
      payslips: [],
      netWorthHistory: [
        {
          year: 2024,
          month: 6,
          cash: initCash,
          investments: 0,
          debt: 0,
          netWorth: initCash,
        },
      ],
      startup: {
        active: false,
        companyName: `${profile.name}科技`,
        stage: 'seed',
        companyCash: 0,
        monthlyRevenue: 0,
        monthlyBurn: 0,
        teamSize: 1,
        equityPct: 100,
        monthsRun: 0,
        fundingRounds: 0,
        hasVetoClause: false,
      },
      bankCardLast4: '1024',
    },
    chats: [
      {
        id: 'chat_mom_init',
        channel: 'private',
        threadId: 'npc_mom',
        threadTitle: '妈妈',
        senderNpcId: 'npc_mom',
        senderName: '妈妈',
        text: '房租交了吗？别老吃泡面，实在不行先回家歇两个月。',
        year: 2024,
        month: 6,
        unread: true,
        replyOptions: [
          {
            id: 'r_ok',
            label: '挺好的妈，下周面试',
            replyText: '挺好的妈，下周有家公司叫我面试，看起来还行。',
            npcResponse: '那就好，记住多穿件衬衫，别总低头看手机。',
            familyDelta: 4,
            sanityDelta: 2,
          },
          {
            id: 'r_tough',
            label: '工作挺难找的…',
            replyText: '投了快一百份，就回了两家，房租快到期了。',
            npcResponse: '别硬撑着，妈微信先给你转一千应急。',
            familyDelta: 5,
            sanityDelta: 3,
          },
        ],
      },
      {
        id: 'chat_landlord_init',
        channel: 'private',
        threadId: 'npc_landlord',
        threadTitle: '房东刘叔',
        senderNpcId: 'npc_landlord',
        senderName: '房东刘叔',
        text: '下个月 1 号交房租 1850，顺便说一声，水电表周末我过来抄一下。',
        year: 2024,
        month: 6,
        unread: true,
      },
      {
        id: 'chat_hr_init',
        channel: 'work_group',
        threadId: 'group_notice',
        threadTitle: '求职通知与动态',
        senderNpcId: 'npc_lisa_hr',
        senderName: 'Lisa 陈 (HR)',
        text: '【面试邀请】我们是一家充满活力、扁平化管理、拥有无限发展潜力的团队。期待周二上午十点与您深入交流！',
        year: 2024,
        month: 6,
        unread: true,
      },
    ],
    moments: [
      {
        id: 'mom_init_1',
        authorNpcId: 'npc_zhangwei',
        authorName: '张伟',
        authorRole: '资深老油条',
        text: '刚入职的年轻人记住一条：别把公司的口号当劳动合同。',
        year: 2024,
        month: 6,
        likes: 23,
        likedByPlayer: false,
        comments: [{ authorName: '陈默', text: '这话我十年前听过，当时没信。' }],
      },
      {
        id: 'mom_init_2',
        authorNpcId: 'npc_zhao_juan',
        authorName: '赵鹏',
        authorRole: '卷王同事',
        text: '凌晨一点的写字楼真安静，这是属于奋斗者的黄金三小时。#感恩平台',
        year: 2024,
        month: 6,
        likes: 5,
        likedByPlayer: false,
        comments: [{ authorName: '王建国', text: '好状态，保持！' }],
      },
    ],
    timeline: [
      {
        year: 2024,
        month: 6,
        age: 22,
        category: 'life',
        text: `毕业搬进城中村隔断间，银行卡尾号 1024，可用余额 ¥${initCash.toLocaleString()}。`,
      },
    ],
    jobOffers: buildJobOffers(
      {
        tier: 'P0',
        companyId: startCompany.id,
        stats,
        macroCycle: 'stable',
        rngState: normalizedSeed,
      } as GameState,
      dataset.companies,
    ),
    counters: {
      totalTurns: 0,
      overtimeHours: 0,
      companyChanges: 0,
      layoffCount: 0,
      helpedCount: 0,
      betrayedCount: 0,
      missedFamilyMoments: 0,
      boomerangRepeatCount: 0,
      boomerangBreakCount: 0,
      arbitrationWins: 0,
      evidenceCollected: 0,
      highestTier: 'P0',
      peakNetWorth: initCash,
      workYears: 0,
    },
    activeFlashback: null,
    pendingPayslipModal: null,
    endingReport: null,
    lastShake: 0,
    lastSoundCue: null,
  };

  if (!dataset.events.some((e) => e.id === state.currentEventId)) {
    state.currentEventId = dataset.events[0]?.id ?? null;
  }

  recomputeDerivedHiddenMetrics(state);
  state.availableActions = dealTurnActions(state);
  return state;
}

export function buildJobOffers(state: GameState, companies: readonly CompanyTemplate[]): JobOffer[] {
  const currentRank = getTierRank(state.tier);
  const macroMult = state.macroCycle === 'boom' ? 1.15 : state.macroCycle === 'stable' ? 1.0 : 0.88;
  const targetTier = state.tier === 'P0' ? 'P1' : state.tier;
  const baseByRank = [0, 9500, 12500, 18500, 27000, 39000, 56000, 88000, 138000];
  const baseSalary = baseByRank[Math.min(8, Math.max(1, getTierRank(targetTier)))];

  return companies
    .filter((c) => c.id !== 'comp_startup_self' && (state.tier === 'P0' ? c.minTierRank <= 1 : c.minTierRank <= currentRank + 1))
    .slice(0, 5)
    .map((c, idx) => {
      const sal = Math.round((baseSalary * c.baseSalaryMultiplier * macroMult * (1 + (state.stats.competence - 45) * 0.004)) / 100) * 100;
      return {
        id: `offer_${c.id}_${idx}_${state.year ?? 2024}`,
        companyId: c.id,
        companyName: c.name,
        tier: state.tier === 'P0' ? 'P1' : state.tier === 'S' ? 'M2' : state.tier,
        monthlySalary: Math.max(6500, sal),
        pitch: c.pitch,
        hiddenTruth: c.hiddenTruth,
        requiresNetwork: c.minTierRank >= 5 ? 55 : undefined,
      };
    });
}

function advanceCalendar(state: GameState, monthsToAdd: number, daysToAdd = 0): number {
  const startYear = state.year;
  state.day += daysToAdd;
  while (state.day > 30) {
    state.day -= 30;
    monthsToAdd += 1;
  }
  state.month += monthsToAdd;
  while (state.month > 12) {
    state.month -= 12;
    state.year += 1;
    state.age += 1;
    if (state.employed || state.economy.startup.active) {
      state.counters.workYears += 1;
    }
    // 每年房租温和上涨
    if (state.economy.housing !== 'owned_apartment') {
      state.economy.rentMonthly = Math.round(state.economy.rentMonthly * 1.03);
    }
    // 宏观周期缓慢演化
    const cycleRoll = nextFloat(state.rngState);
    state.rngState = cycleRoll.state;
    const prev = state.macroCycle;
    if (cycleRoll.value < 0.25) {
      state.macroCycle = prev === 'boom' ? 'stable' : prev === 'stable' ? 'winter' : 'stable';
    } else if (cycleRoll.value > 0.8) {
      state.macroCycle = prev === 'winter' ? 'stable' : 'boom';
    }
  }
  if (state.economy.hasChild) {
    state.economy.childAgeMonths += monthsToAdd;
  }
  if (state.age >= 36 && state.profile.familyBackground !== 'middle_class') {
    state.economy.parentsNeedCare = true;
  }
  return state.year - startYear;
}

function getLivingExpenses(state: GameState): { living: number; other: number } {
  const baseLiving =
    state.economy.housing === 'partition' ? 1600 : state.economy.housing === 'studio' ? 2300 : 3000;
  let other = 0;
  if (state.economy.married) other += 1200;
  if (state.economy.hasChild) other += 2600;
  if (state.economy.parentsNeedCare) other += 1500;
  if (state.economy.carLoanBalance > 0) other += state.economy.carLoanMonthly;
  return { living: baseLiving, other };
}

function getCompany(dataset: GameDataset, companyId: string): CompanyTemplate | undefined {
  return dataset.companies.find((c) => c.id === companyId);
}

function pushSeenEvent(state: GameState, eventId: string): void {
  const idx = state.seenEvents.indexOf(eventId);
  if (idx !== -1) {
    state.seenEvents.splice(idx, 1);
  }
  state.seenEvents.push(eventId);
}

/**
 * 分配一个晚间/周末主动时间行动点（从当前动态手牌中选取，同一回合内不重复点同一张卡）。
 */
export function performFreeTimeAction(
  prev: GameState,
  actionId: FreeTimeActionId,
  dataset: GameDataset,
): GameState {
  if (prev.phase !== 'action') return prev;
  const spec = ACTION_SPEC_MAP.get(actionId);
  if (!spec) return prev;
  if (prev.actionPointsLeft <= 0) return prev;
  if (prev.actionsTakenThisTurn.includes(actionId)) return prev;
  if (spec.requiresEmployed && !prev.employed) return prev;

  const state = structuredClone(prev);
  state.actionPointsLeft -= spec.energyCost;
  state.actionsTakenThisTurn.push(actionId);
  state.economy.cash = sanitizeMoney(state.economy.cash - spec.moneyCost);

  const feedback = spec.apply(state, (s) => {
    s.jobOffers = buildJobOffers(s, dataset.companies);
  });

  state.lastActionFeedback = feedback;
  recomputeDerivedHiddenMetrics(state);

  // 行动点用完自动进入叙事事件阶段，并记录本回合已做行动供下回合降权
  if (state.actionPointsLeft <= 0) {
    state.lastTurnActions = [...state.actionsTakenThisTurn];
    return enterEventPhase(state, dataset);
  }
  return state;
}

/**
 * 每回合 1 次“换一批安排”：避开当前手牌重新抽取 6 张情境行动卡。
 */
export function rerollFreeTimeActions(prev: GameState): GameState {
  if (prev.phase !== 'action' || prev.rerollActionsLeft <= 0) return prev;
  const state = structuredClone(prev);
  const avoidIds = [...state.availableActions, ...state.actionsTakenThisTurn];
  state.availableActions = dealTurnActions(state, avoidIds);
  state.rerollActionsLeft -= 1;
  state.lastActionFeedback = '你划掉了原本的日程，临时想出了另一批下班后的安排。';
  return state;
}

export function skipActionsToEvent(prev: GameState, dataset: GameDataset): GameState {
  if (prev.phase !== 'action') return prev;
  const state = structuredClone(prev);
  state.lastTurnActions = [...state.actionsTakenThisTurn];
  return enterEventPhase(state, dataset);
}

function enterEventPhase(state: GameState, dataset: GameDataset): GameState {
  const nextEvent = pickNextEvent(state, dataset.events);
  state.currentEventId = nextEvent.id;
  state.phase = 'event';
  state.pendingOutcome = null;
  state.activeFlashback = null;
  state.lastSoundCue = nextEvent.boomerangMirrorOf ? 'message' : null;
  pushSeenEvent(state, nextEvent.id);
  return state;
}

export function chooseEventOption(
  prev: GameState,
  choiceId: string,
  dataset: GameDataset,
): GameState {
  if (prev.phase !== 'event' || !prev.currentEventId) return prev;
  const event = dataset.events.find((e) => e.id === prev.currentEventId);
  if (!event) return prev;

  const visibleChoices = getVisibleChoices(prev, event);
  const choice = visibleChoices.find((c) => c.id === choiceId) ?? visibleChoices[0];
  if (!choice) return prev;

  const state = structuredClone(prev);
  state.activeFlashback = null;
  state.lastShake = 0;
  state.lastSoundCue = null;

  const fx = choice.effects;
  let extraNote: string | undefined;
  let evidenceGained: string | undefined;
  let flashbackData = undefined;

  if (fx) {
    applyVisibleDelta(state.stats, fx.stats);
    applyHiddenDelta(state.hidden, fx.hidden);

    if (fx.cashDelta) {
      state.economy.cash = sanitizeMoney(state.economy.cash + fx.cashDelta);
      if (fx.cashDelta > 0) state.economy.totalIncome += fx.cashDelta;
    }
    if (fx.salaryPctDelta && state.employed) {
      state.economy.monthlyBaseSalary = Math.max(
        5000,
        Math.round(state.economy.monthlyBaseSalary * (1 + fx.salaryPctDelta)),
      );
    }
    if (fx.overtimeHours) {
      state.counters.overtimeHours += fx.overtimeHours;
    }
    if (fx.setFlags) {
      for (const f of fx.setFlags) {
        if (!state.flags.includes(f)) state.flags.push(f);
      }
    }
    if (fx.clearFlags) {
      state.flags = state.flags.filter((f) => !fx.clearFlags!.includes(f));
    }
    if (fx.addEvidence) {
      const ev = createEvidenceFromDraft(state, fx.addEvidence, event.id);
      if (!state.evidence.some((e) => e.id === ev.id)) {
        state.evidence.push(ev);
        state.counters.evidenceCollected += 1;
        evidenceGained = ev.title;
      }
    }
    if (fx.npcMemory) {
      addNpcMemory(
        state,
        fx.npcMemory.npcId,
        {
          eventId: event.id,
          sentiment: fx.npcMemory.sentiment,
          summary: fx.npcMemory.summary,
        },
        fx.npcMemory.affinityDelta,
      );
    }
    if (fx.scheduleEvents) {
      for (const s of fx.scheduleEvents) {
        state.delayedQueue.push({
          eventId: s.eventId,
          triggerTurn: state.turn + Math.max(1, s.delayTurns),
          priority: s.priority ?? 10,
        });
      }
    }
    if (fx.recordBoomerangSeed) {
      const seedDef = fx.recordBoomerangSeed;
      const npc = seedDef.aggressorNpcId ? dataset.npcs.find((n) => n.id === seedDef.aggressorNpcId) : undefined;
      state.boomerangSeeds[seedDef.pairId] = {
        pairId: seedDef.pairId,
        year: state.year,
        month: state.month,
        age: state.age,
        scene: event.scene,
        aggressorName: seedDef.aggressorNameOverride ?? npc?.name ?? '直属领导',
        aggressorRole: seedDef.aggressorRoleOverride ?? npc?.roleTitle ?? '上级',
        quote: seedDef.quote,
        playerFeeling: seedDef.feeling,
        playerChoiceText: choice.text,
      };
    }
    if (fx.resolveBoomerangMirror) {
      const res = fx.resolveBoomerangMirror;
      state.boomerangResolved[res.pairId] = res.role;
      const seed = state.boomerangSeeds[res.pairId];
      const pairDef = dataset.boomerangs.find((b) => b.id === res.pairId);
      if (res.role === 'repeat') {
        state.counters.boomerangRepeatCount += 1;
        state.lastSoundCue = 'boomerang';
      } else {
        state.counters.boomerangBreakCount += 1;
        state.lastSoundCue = 'warning';
      }
      flashbackData = {
        pairId: res.pairId,
        mode: res.role,
        seedYear: seed?.year ?? state.year - 8,
        seedAge: seed?.age ?? Math.max(22, state.age - 8),
        aggressorName: seed?.aggressorName ?? '当年那位领导',
        aggressorRole: seed?.aggressorRole ?? '上级',
        seedQuote: seed?.quote ?? pairDef?.defaultQuote ?? '“年轻人多历练一下。”',
        playerFeeling: seed?.playerFeeling ?? pairDef?.defaultFeeling ?? '你当时憋得一整晚没睡着。',
        currentQuote: res.currentQuote,
      };
      state.activeFlashback = flashbackData;
      state.timeline.push({
        year: state.year,
        month: state.month,
        age: state.age,
        category: 'boomerang',
        text:
          res.role === 'repeat'
            ? `【回响】${pairDef?.title ?? res.pairId} — 你说出了和当年相似的话。`
            : `【破局】${pairDef?.title ?? res.pairId} — 这一次，你没有沿用当年的做法。`,
      });
    }
    if (fx.promotionAttempt && fx.promotionAttempt !== 'none') {
      const res = evaluatePromotion(state, getCompany(dataset, state.companyId), fx.promotionAttempt);
      extraNote = res.reason;
    }
    if (fx.startJobOfferCompanyId) {
      const comp = getCompany(dataset, fx.startJobOfferCompanyId) ?? dataset.companies[0];
      const baseOffer = state.tier === 'P0' ? 9200 : Math.max(state.economy.monthlyBaseSalary, 11000);
      const salary = Math.round((baseOffer * comp.baseSalaryMultiplier) / 100) * 100;
      acceptCompanyJob(state, comp, state.tier === 'P0' ? 'P1' : state.tier, salary);
      extraNote = `已入职 ${comp.name}，税前月薪 ¥${salary.toLocaleString()}。`;
    }
    if (fx.triggerLayoff) {
      const mode = fx.triggerLayoff.forcedMode ?? 'dispute';
      if (mode === 'dispute') {
        const res = resolveDisputeWithEvidence(state, 'pip');
        const sev = calculateSeverance(state.economy.monthlyBaseSalary, state.economy.monthsAtCurrentCompany, res.severanceMode);
        state.economy.cash += sev;
        state.economy.totalIncome += sev;
        if (res.severanceMode === 'N+1' || res.severanceMode === '2N') {
          if (!state.flags.includes('flag_got_full_n_plus_1')) state.flags.push('flag_got_full_n_plus_1');
        }
        extraNote = `${res.narrative} 到账赔偿：¥${sev.toLocaleString()}。`;
      } else {
        const sev = calculateSeverance(state.economy.monthlyBaseSalary, state.economy.monthsAtCurrentCompany, mode);
        state.economy.cash += sev;
        state.economy.totalIncome += sev;
        if (mode !== 'none' && !state.flags.includes('flag_got_full_n_plus_1')) state.flags.push('flag_got_full_n_plus_1');
        extraNote = `离职结算：${mode === 'none' ? '未拿到赔偿' : `拿到 ${mode} 赔偿 ¥${sev.toLocaleString()}`}。`;
      }
      state.employed = false;
      state.counters.layoffCount += 1;
      state.economy.monthsAtCurrentCompany = 0;
      state.jobOffers = buildJobOffers(state, dataset.companies);
      state.timeline.push({
        year: state.year,
        month: state.month,
        age: state.age,
        category: 'career',
        text: `离开 ${state.companyName}（裁员/优化结算）。`,
      });
    }
    if (fx.triggerArbitration) {
      const res = resolveDisputeWithEvidence(state, 'arbitration');
      const sev = calculateSeverance(state.economy.monthlyBaseSalary || 12000, Math.max(12, state.economy.monthsAtCurrentCompany), res.severanceMode);
      state.economy.cash += sev;
      state.economy.totalIncome += sev;
      if (res.outcome === 'counter_win' || res.outcome === 'full_compensation') {
        state.counters.arbitrationWins += 1;
        if (!state.flags.includes('flag_got_full_n_plus_1')) state.flags.push('flag_got_full_n_plus_1');
      }
      extraNote = `${res.narrative} 仲裁结果到账：¥${sev.toLocaleString()}。`;
    }
    if (fx.startStartup) {
      startStartupInternal(state, fx.startStartup.companyName ?? `${state.profile.name}智造`, fx.startStartup.seedCapital ?? 180000);
      extraNote = `你带着破釜沉舟的签字创立了「${state.economy.startup.companyName}」。`;
    }
    if (fx.startupDelta && state.economy.startup.active) {
      const sd = fx.startupDelta;
      if (sd.cashDelta) state.economy.startup.companyCash += sd.cashDelta;
      if (sd.revenueDelta) state.economy.startup.monthlyRevenue = Math.max(0, state.economy.startup.monthlyRevenue + sd.revenueDelta);
      if (sd.burnDelta) state.economy.startup.monthlyBurn = Math.max(20000, state.economy.startup.monthlyBurn + sd.burnDelta);
      if (sd.teamDelta) state.economy.startup.teamSize = Math.max(1, state.economy.startup.teamSize + sd.teamDelta);
      if (sd.equityDelta) state.economy.startup.equityPct = clamp(state.economy.startup.equityPct + sd.equityDelta, 1, 100);
      if (sd.stage) state.economy.startup.stage = sd.stage;
      if (sd.vetoClause !== undefined) state.economy.startup.hasVetoClause = sd.vetoClause;
      if (sd.stage === 'acquired') {
        const cashOut = Math.round(Math.max(1_800_000, state.economy.startup.companyCash * 2.5) * (state.economy.startup.equityPct / 100));
        state.economy.cash += cashOut;
        state.economy.totalIncome += cashOut;
        extraNote = `公司被收购，你的股份折现到账 ¥${cashOut.toLocaleString()}。`;
      } else if (sd.stage === 'ipo') {
        const cashOut = Math.round(12_000_000 * (state.economy.startup.equityPct / 100));
        state.economy.cash += cashOut;
        state.economy.totalIncome += cashOut;
        extraNote = `敲钟当天，账面身家兑现首期 ¥${cashOut.toLocaleString()}。`;
      }
    }
    if (fx.buyHouse) {
      const down = Math.round(fx.buyHouse.price * fx.buyHouse.downPaymentPct);
      const loan = fx.buyHouse.price - down;
      if (state.economy.cash >= down) {
        state.economy.cash -= down;
        state.economy.housing = 'owned_apartment';
        state.economy.rentMonthly = 0;
        state.economy.mortgageBalance = loan;
        state.economy.mortgageMonthsLeft = 360;
        state.economy.mortgageMonthly = calculateMortgagePayment(loan, 0.036, 360);
        if (!state.flags.includes('flag_bought_house')) state.flags.push('flag_bought_house');
        extraNote = `买房签约成功！首付 ¥${down.toLocaleString()}，未来 30 年月供 ¥${state.economy.mortgageMonthly.toLocaleString()}。`;
        state.timeline.push({
          year: state.year,
          month: state.month,
          age: state.age,
          category: 'finance',
          text: `购入商品房，背上 30 年房贷 ¥${Math.round(loan / 10000)} 万（月供 ¥${state.economy.mortgageMonthly.toLocaleString()}）。`,
        });
      }
    }
    if (fx.upgradeHousing) {
      state.economy.housing = fx.upgradeHousing;
      if (fx.upgradeHousing === 'studio') state.economy.rentMonthly = Math.max(state.economy.rentMonthly, 3200);
    }
    if (fx.marry && !state.economy.married) {
      state.economy.married = true;
      if (!state.flags.includes('flag_married')) state.flags.push('flag_married');
      state.timeline.push({ year: state.year, month: state.month, age: state.age, category: 'life', text: '领证结婚，人生进入了双人账本模式。' });
    }
    if (fx.haveChild && !state.economy.hasChild) {
      state.economy.hasChild = true;
      if (!state.flags.includes('flag_has_child')) state.flags.push('flag_has_child');
      state.timeline.push({ year: state.year, month: state.month, age: state.age, category: 'life', text: '孩子出生了。你第一次觉得周末两小时也像黄金一样贵。' });
    }
    if (fx.missFamilyMoment) state.counters.missedFamilyMoments += 1;
    if (fx.helpPerson) state.counters.helpedCount += 1;
    if (fx.betrayPerson) state.counters.betrayedCount += 1;
    if (fx.workChatMessage) {
      const sender = fx.workChatMessage.senderNpcId === 'system' ? { name: '系统通知' } : dataset.npcs.find((n) => n.id === fx.workChatMessage!.senderNpcId);
      state.chats.unshift({
        id: `wc_${state.turn}_${state.chats.length}`,
        channel: 'work_group',
        threadId: 'group_work',
        threadTitle: `${state.companyName} 大群`,
        senderNpcId: fx.workChatMessage.senderNpcId,
        senderName: sender?.name ?? '同事',
        text: fx.workChatMessage.text,
        year: state.year,
        month: state.month,
        unread: true,
      });
    }
    if (fx.privateChatMessage) {
      const sender = dataset.npcs.find((n) => n.id === fx.privateChatMessage!.senderNpcId);
      state.chats.unshift({
        id: `pc_${state.turn}_${state.chats.length}`,
        channel: 'private',
        threadId: fx.privateChatMessage.senderNpcId,
        threadTitle: sender?.name ?? '联系人',
        senderNpcId: fx.privateChatMessage.senderNpcId,
        senderName: sender?.name ?? '联系人',
        text: fx.privateChatMessage.text,
        year: state.year,
        month: state.month,
        unread: true,
      });
    }
    if (fx.momentPost) {
      const author = dataset.npcs.find((n) => n.id === fx.momentPost!.authorNpcId);
      state.moments.unshift({
        id: `mom_${state.turn}_${state.moments.length}`,
        authorNpcId: fx.momentPost.authorNpcId,
        authorName: author?.name ?? '同事',
        authorRole: author?.roleTitle ?? '职场人',
        text: fx.momentPost.text,
        year: state.year,
        month: state.month,
        likes: 8 + Math.floor(nextFloat(state.rngState).value * 18),
        likedByPlayer: false,
        comments: [],
      });
    }
    if (fx.timelineNote) {
      state.timeline.push({ year: state.year, month: state.month, age: state.age, category: 'career', text: fx.timelineNote });
    }
    if (fx.shake) state.lastShake = fx.shake;
    if (fx.soundCue) state.lastSoundCue = fx.soundCue;
    if (fx.forceEndingId) {
      state.endingReport = buildEndingReport(state, dataset.endings, fx.forceEndingId);
      state.phase = 'ended';
      return state;
    }
  }

  recomputeDerivedHiddenMetrics(state);
  state.pendingOutcome = {
    choiceText: choice.text,
    resultText: choice.resultText,
    nextEventId: choice.nextEventId,
    evidenceGained,
    specialNote: extraNote,
    flashback: flashbackData,
  };
  state.phase = 'outcome';
  return state;
}

/**
 * 结算结果并推进时间轴、工资条、NPC 演化、崩溃/退休检查。
 */
export function advanceAfterOutcome(prev: GameState, dataset: GameDataset): GameState {
  if (prev.phase !== 'outcome') return prev;
  const state = structuredClone(prev);
  const chainedNext = state.pendingOutcome?.nextEventId;
  state.pendingOutcome = null;
  state.activeFlashback = null;
  state.lastShake = 0;

  // 若存在紧接的 DAG 子事件，立即跳转，不推进整季时间
  if (chainedNext && dataset.events.some((e) => e.id === chainedNext)) {
    state.currentEventId = chainedNext;
    state.phase = 'event';
    pushSeenEvent(state, chainedNext);
    return state;
  }

  state.turn += 1;
  state.counters.totalTurns += 1;

  // 推进时间与财务结算
  if (state.tier === 'P0') {
    advanceCalendar(state, 0, 5);
  } else {
    const months = !state.employed && !state.economy.startup.active ? 3 : getStepMonthsForTier(state.tier);
    const company = getCompany(dataset, state.companyId);
    const hfRate = company?.housingFundRate ?? 0.08;
    const overtimeLvl = company?.overtimeLevel ?? 2;
    let latestMajorPayslip = null;
    let latestPayslip = null;

    for (let m = 0; m < months; m++) {
      advanceCalendar(state, 1, 0);
      if (state.employed) {
        state.economy.monthsAtCurrentCompany += 1;
      }

      // 创业账本演化
      if (state.economy.startup.active) {
        state.economy.startup.monthsRun += 1;
        const delta = state.economy.startup.monthlyRevenue - state.economy.startup.monthlyBurn;
        state.economy.startup.companyCash = Math.round(state.economy.startup.companyCash + delta);
        // 有一定增长或萎缩
        const revGrowth = state.macroCycle === 'boom' ? 1.04 : state.macroCycle === 'stable' ? 1.015 : 0.985;
        state.economy.startup.monthlyRevenue = Math.round(state.economy.startup.monthlyRevenue * revGrowth);
        if (state.economy.startup.companyCash <= 0 && state.economy.startup.stage !== 'bankrupt') {
          state.economy.startup.stage = 'bankrupt';
          state.economy.startup.active = false;
          state.employed = false;
          state.timeline.push({
            year: state.year,
            month: state.month,
            age: state.age,
            category: 'startup',
            text: `对公账户归零，「${state.economy.startup.companyName}」正式清算关停。`,
          });
        }
      }

      const { living, other } = getLivingExpenses(state);
      const rentOrMortgage = state.economy.housing === 'owned_apartment' ? state.economy.mortgageMonthly : state.economy.rentMonthly;
      const isYearEnd = state.month === 12 && state.employed && !state.economy.startup.active;
      const bonusMult = company?.bonusMonthsBase ?? 1.5;
      const statusBonusFactor =
        state.companyStatus === 'hypergrowth' ? 1.35 : state.companyStatus === 'healthy' ? 1.0 : state.companyStatus === 'stagnant' ? 0.65 : 0.25;
      const yearEndBonus = isYearEnd ? Math.round(state.economy.monthlyBaseSalary * bonusMult * statusBonusFactor * (0.6 + state.kpi / 160)) : 0;
      const perfBonus = state.employed ? Math.round(state.economy.monthlyBaseSalary * 0.08 * (state.kpi / 80)) : 0;
      const overtimeHours = state.employed ? (overtimeLvl - 1) * 14 + (state.companyStatus === 'crisis' ? 12 : 0) : 0;
      const overtimePay = state.employed && overtimeLvl <= 2 ? Math.round(overtimeHours * 35) : 0;

      const slip = calculateMonthlyPayroll({
        year: state.year,
        month: state.month,
        age: state.age,
        companyName: state.employed ? state.companyName : state.economy.startup.active ? state.economy.startup.companyName : '待业中',
        tier: state.tier,
        employed: state.employed || state.economy.startup.active,
        baseSalary: state.economy.monthlyBaseSalary,
        housingFundRate: hfRate,
        perfBonus,
        yearEndBonus,
        overtimePay,
        overtimeHours,
        specialDeduction: getSpecialDeduction(state.economy),
        rentOrMortgage,
        livingCost: living,
        otherExpense: other,
        macroCycle: state.macroCycle,
        isStartup: state.economy.startup.active,
        hasMajorChange: yearEndBonus > 0 || state.month === 1 || m === months - 1,
      });

      state.economy.cash = sanitizeMoney(state.economy.cash + slip.netCashFlow);
      state.economy.housingFundTotal += slip.housingFundPersonal + slip.housingFundCompany;
      state.economy.totalIncome += slip.netPay;
      state.economy.totalTaxPaid += slip.incomeTax;
      state.counters.overtimeHours += slip.overtimeHours;

      if (state.economy.mortgageBalance > 0 && state.economy.mortgageMonthsLeft > 0) {
        const principalPaid = Math.min(state.economy.mortgageBalance, Math.round(state.economy.mortgageMonthly * 0.55));
        state.economy.mortgageBalance = Math.max(0, state.economy.mortgageBalance - principalPaid);
        state.economy.mortgageMonthsLeft -= 1;
      }
      if (state.economy.carLoanBalance > 0 && state.economy.carLoanMonthsLeft > 0) {
        state.economy.carLoanBalance = Math.max(0, state.economy.carLoanBalance - state.economy.carLoanMonthly);
        state.economy.carLoanMonthsLeft -= 1;
      }

      state.rngState = applyMonthlyInvestmentReturns(state.economy, state.macroCycle, state.rngState);
      state.economy.payslips.push(slip);
      if (state.economy.payslips.length > 48) state.economy.payslips.splice(0, state.economy.payslips.length - 48);

      latestPayslip = slip;
      if (slip.yearEndBonus > 0) latestMajorPayslip = slip;

      // 温和平缓的被动消耗，确保绝大部分玩家都能顺利走到 32-42 岁并体验回旋镖
      const healthDrain = overtimeLvl >= 4 ? -1.4 : overtimeLvl === 3 ? -0.9 : -0.45;
      const sanityDrain = state.economy.startup.active ? -1.2 : overtimeLvl >= 4 ? -1.5 : overtimeLvl === 3 ? -0.8 : -0.4;
      applyVisibleDelta(state.stats, {
        health: Math.round(healthDrain),
        sanity: Math.round(sanityDrain),
      });
    }

    const netWorth = getNetWorth(state.economy);
    state.counters.peakNetWorth = Math.max(state.counters.peakNetWorth, netWorth);
    state.economy.netWorthHistory.push({
      year: state.year,
      month: state.month,
      cash: state.economy.cash,
      investments: state.economy.safeInvest + state.economy.stockInvest,
      debt: state.economy.mortgageBalance + state.economy.carLoanBalance,
      netWorth,
    });
    if (state.economy.netWorthHistory.length > 60) state.economy.netWorthHistory.shift();

    state.pendingPayslipModal = latestMajorPayslip ?? latestPayslip;
  }

  // 若试用期已满 3 个月仍为 P1，推进转正评估；满 6 个月保底转正进入 P2
  if (state.employed && state.tier === 'P1' && state.economy.monthsAtCurrentCompany >= 3) {
    const res = evaluatePromotion(state, getCompany(dataset, state.companyId), 'auto');
    if (!res.promoted && state.economy.monthsAtCurrentCompany >= 6) {
      state.tier = 'P2';
      state.economy.monthlyBaseSalary = Math.max(state.economy.monthlyBaseSalary, 10500);
      state.counters.highestTier = pickHigherTier(state.counters.highestTier, 'P2');
    }
  }

  // 随机更新公司状态与猎头列表
  const statusRoll = nextFloat(state.rngState);
  state.rngState = statusRoll.state;
  if (statusRoll.value < 0.14) {
    state.companyStatus = pick(state.rngState, ['healthy', 'stagnant', 'cost_cutting', 'hypergrowth', 'crisis'] as const).value;
    state.rngState = nextFloat(state.rngState).state;
  }
  if (state.turn % 3 === 0) {
    state.jobOffers = buildJobOffers(state, dataset.companies);
  }
  state.flags = state.flags.filter((f) => f !== 'contacted_headhunter_recently');

  // 推动 NPC 轨迹与隐藏派生属性
  evolveNpcsForTurn(state);
  recomputeDerivedHiddenMetrics(state);
  if (state.timeline.length > 60) state.timeline.splice(0, state.timeline.length - 60);
  if (state.chats.length > 50) state.chats.splice(50);
  if (state.moments.length > 30) state.moments.splice(30);

  // 检查是否满足结局条件
  if (state.stats.health <= 0 || state.stats.sanity <= 0 || state.age >= 50 || state.economy.startup.stage === 'ipo' || state.economy.startup.stage === 'acquired' || state.economy.startup.stage === 'bankrupt') {
    state.endingReport = buildEndingReport(state, dataset.endings);
    state.phase = 'ended';
    return state;
  }

  // 回到下一回合的行动点分配阶段
  const comp = getCompany(dataset, state.companyId);
  state.forcedOvertimePenalty = Boolean(state.employed && comp && comp.overtimeLevel === 4);
  state.actionPointsMax = 2;
  state.actionPointsLeft = state.forcedOvertimePenalty ? 1 : 2;
  state.actionsTakenThisTurn = [];
  state.rerollActionsLeft = 1;
  state.availableActions = dealTurnActions(state);
  state.lastActionFeedback = state.forcedOvertimePenalty
    ? '公司本周强制开启大小周/996，你的一个周末行动点被“义务加班”征用了。'
    : null;
  state.phase = 'action';
  return state;
}

export function acceptCompanyJob(
  state: GameState,
  comp: CompanyTemplate,
  tier: GameState['tier'],
  monthlySalary: number,
): void {
  if (state.employed && state.companyId !== comp.id) {
    state.counters.companyChanges += 1;
  }
  state.companyId = comp.id;
  state.companyName = comp.name;
  state.companyStatus = comp.stability >= 75 ? 'healthy' : comp.stability >= 55 ? 'stagnant' : 'hypergrowth';
  state.employed = true;
  state.tier = tier;
  state.economy.monthlyBaseSalary = Math.max(5500, Math.round(monthlySalary));
  state.economy.monthsAtCurrentCompany = 0;
  state.economy.lastJobChangeYear = state.year;
  state.economy.startup.active = false;
  state.counters.highestTier = pickHigherTier(state.counters.highestTier, tier);
  state.timeline.push({
    year: state.year,
    month: state.month,
    age: state.age,
    category: 'career',
    text: `入职 ${comp.name}（${tier} · ${getTierLabel(tier)}），月薪 ¥${state.economy.monthlyBaseSalary.toLocaleString()}。`,
  });
  if (state.phase === 'action') {
    state.availableActions = dealTurnActions(state);
  }
}

function startStartupInternal(state: GameState, companyName: string, seedCapital: number): void {
  const actualInvest = Math.min(Math.max(50000, seedCapital), Math.max(50000, state.economy.cash - 20000));
  state.economy.cash = Math.max(10000, state.economy.cash - actualInvest);
  state.employed = true;
  state.tier = 'S';
  state.companyId = 'comp_startup_self';
  state.companyName = companyName;
  state.companyStatus = 'hypergrowth';
  state.economy.monthlyBaseSalary = 12000;
  state.economy.startup = {
    active: true,
    companyName,
    stage: 'seed',
    companyCash: actualInvest + 450000,
    monthlyRevenue: 35000,
    monthlyBurn: 95000,
    teamSize: 4,
    equityPct: 68,
    monthsRun: 0,
    fundingRounds: 0,
    hasVetoClause: false,
  };
  state.counters.highestTier = pickHigherTier(state.counters.highestTier, 'S');
  state.timeline.push({
    year: state.year,
    month: state.month,
    age: state.age,
    category: 'startup',
    text: `自主创业创立「${companyName}」，个人出资 ¥${actualInvest.toLocaleString()}。`,
  });
  if (state.phase === 'action') {
    state.availableActions = dealTurnActions(state);
  }
}

// 手机端交互操作
export function applyToJobOffer(prev: GameState, offerId: string, dataset: GameDataset): { state: GameState; message: string } {
  const state = structuredClone(prev);
  const offer = state.jobOffers.find((o) => o.id === offerId);
  if (!offer) return { state, message: '该岗位已关闭或被内部消化。' };
  if (offer.requiresNetwork && state.stats.network < offer.requiresNetwork) {
    return { state, message: `对方要求行业人脉至少 ${offer.requiresNetwork}，猎头已读未回。` };
  }
  const comp = getCompany(dataset, offer.companyId);
  if (!comp) return { state, message: '公司信息异常。' };
  acceptCompanyJob(state, comp, offer.tier, offer.monthlySalary);
  return { state, message: `你已接受 ${offer.companyName} 的 Offer，月薪 ¥${offer.monthlySalary.toLocaleString()}。` };
}

export function requestPromotionFromPhone(prev: GameState, dataset: GameDataset, track: 'management' | 'expert'): { state: GameState; message: string } {
  const state = structuredClone(prev);
  const res = evaluatePromotion(state, getCompany(dataset, state.companyId), track);
  if (res.promoted && state.phase === 'action') {
    state.availableActions = dealTurnActions(state);
  }
  return { state, message: res.reason };
}

export function resignNaked(prev: GameState, dataset: GameDataset): { state: GameState; message: string } {
  const state = structuredClone(prev);
  if (!state.employed) return { state, message: '你目前已经没有工牌可交了。' };
  state.employed = false;
  state.economy.monthsAtCurrentCompany = 0;
  state.stats.sanity = clamp(state.stats.sanity + 14, 0, 100);
  state.stats.happiness = clamp(state.stats.happiness + 12, 0, 100);
  state.jobOffers = buildJobOffers(state, dataset.companies);
  if (state.phase === 'action') {
    state.availableActions = dealTurnActions(state);
  }
  state.timeline.push({ year: state.year, month: state.month, age: state.age, category: 'career', text: `从 ${state.companyName} 裸辞。走出大楼那一刻风很凉。` });
  return { state, message: '工牌放回前台，你选择了裸辞。精神轻松了一点，但房租下月照旧。' };
}

export function startStartupFromPhone(prev: GameState, name: string): { state: GameState; message: string } {
  const state = structuredClone(prev);
  if (state.economy.cash < 80000) {
    return { state, message: '启动创业至少需要 ¥80,000 现金储备（还得留点饭钱）。' };
  }
  startStartupInternal(state, name.trim() || `${state.profile.name}科技`, Math.min(250000, Math.round(state.economy.cash * 0.5)));
  return { state, message: `你注册了「${state.economy.startup.companyName}」，今天起不再有周末。` };
}

export function adjustInvestments(
  prev: GameState,
  target: 'safe' | 'stock',
  action: 'buy' | 'sell',
  amount: number,
): { state: GameState; message: string } {
  const state = structuredClone(prev);
  const amt = Math.max(0, Math.round(amount));
  if (amt <= 0) return { state, message: '金额必须大于 0。' };

  if (action === 'buy') {
    if (state.economy.cash < amt) return { state, message: '活期余额不足。' };
    state.economy.cash -= amt;
    if (target === 'safe') state.economy.safeInvest += amt;
    else {
      state.economy.stockInvest += amt;
      state.economy.stockCostBasis += amt;
    }
    return { state, message: `已买入${target === 'safe' ? '稳健理财' : '股票基金'} ¥${amt.toLocaleString()}。` };
  }

  if (target === 'safe') {
    const sellAmt = Math.min(amt, state.economy.safeInvest);
    state.economy.safeInvest -= sellAmt;
    state.economy.cash += sellAmt;
    return { state, message: `已赎回稳健理财 ¥${sellAmt.toLocaleString()}。` };
  }
  const sellAmt = Math.min(amt, state.economy.stockInvest);
  state.economy.stockInvest -= sellAmt;
  state.economy.cash += sellAmt;
  return { state, message: `已卖出股票基金 ¥${sellAmt.toLocaleString()}。` };
}

export function replyToPrivateChat(prev: GameState, chatId: string, optionId: string): GameState {
  const state = structuredClone(prev);
  const msg = state.chats.find((c) => c.id === chatId);
  if (!msg || !msg.replyOptions) return state;
  const opt = msg.replyOptions.find((o) => o.id === optionId);
  if (!opt) return state;
  msg.unread = false;
  msg.replyOptions = undefined;
  state.chats.push({
    id: `reply_${chatId}_${optionId}`,
    channel: 'private',
    threadId: msg.threadId,
    threadTitle: msg.threadTitle,
    senderNpcId: 'player',
    senderName: '我',
    text: opt.replyText,
    year: state.year,
    month: state.month,
    unread: false,
  });
  if (opt.npcResponse) {
    state.chats.push({
      id: `resp_${chatId}_${optionId}`,
      channel: 'private',
      threadId: msg.threadId,
      threadTitle: msg.threadTitle,
      senderNpcId: msg.senderNpcId,
      senderName: msg.senderName,
      text: opt.npcResponse,
      year: state.year,
      month: state.month,
      unread: false,
    });
  }
  applyVisibleDelta(state.stats, {
    family: opt.familyDelta,
    peerRep: opt.peerDelta,
    sanity: opt.sanityDelta,
  });
  return state;
}

export function toggleLikeMoment(prev: GameState, momentId: string): GameState {
  const state = structuredClone(prev);
  const post = state.moments.find((m) => m.id === momentId);
  if (!post) return state;
  post.likedByPlayer = !post.likedByPlayer;
  post.likes += post.likedByPlayer ? 1 : -1;
  return state;
}

export function markAllChatsRead(prev: GameState, channel: 'work_group' | 'private'): GameState {
  const state = structuredClone(prev);
  for (const c of state.chats) {
    if (c.channel === channel) c.unread = false;
  }
  return state;
}

export function dismissPayslipModal(prev: GameState): GameState {
  const state = structuredClone(prev);
  state.pendingPayslipModal = null;
  return state;
}
