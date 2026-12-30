import { getNetWorth } from './economy';
import { getTierLabel, getTierRank, isAtLeastRank } from './tiers';
import type { EndingDef, EndingReport, GameState } from './types';

export function evaluateEndings(state: GameState, allEndings: readonly EndingDef[], forcedEndingId?: string): string[] {
  const tags = new Set<string>();
  const rank = getTierRank(state.tier);
  const highestRank = getTierRank(state.counters.highestTier);
  const netWorth = getNetWorth(state.economy);
  const validIds = new Set(allEndings.map((e) => e.id));

  if (forcedEndingId && validIds.has(forcedEndingId)) {
    tags.add(forcedEndingId);
  }

  // 健康与精神危机结局
  if (state.stats.health <= 0 || state.flags.includes('ending_hospital_collapse')) {
    tags.add('end_health_cost');
  }
  if (state.stats.sanity <= 0 || state.flags.includes('ending_burnout')) {
    tags.add('end_burnout_reset');
  }

  // 创业结局
  if (state.economy.startup.stage === 'ipo') {
    tags.add('end_startup_ipo');
    tags.add('end_new_venture');
  } else if (state.economy.startup.stage === 'acquired') {
    tags.add('end_startup_acquired');
    tags.add('end_new_venture');
  } else if (state.economy.startup.stage === 'profitable') {
    tags.add('end_new_venture');
    tags.add('end_small_boss');
  } else if (state.economy.startup.stage === 'bankrupt') {
    tags.add('end_dream_bankrupt');
  }

  // 职业顶点结局
  if (state.counters.highestTier === 'M5') tags.add('end_ceo_king');
  if (state.counters.highestTier === 'M4') tags.add('end_vp_tower');
  if (state.counters.highestTier === 'T5') tags.add('end_tech_master');
  if (state.counters.highestTier === 'T4') tags.add('end_chief_architect');
  if (rank >= 6 && state.counters.overtimeHours >= 3800) tags.add('end_company_is_home');
  if (rank >= 5 && state.stats.family <= 30) tags.add('end_tea_cools');
  if (state.counters.highestTier === 'P2' || state.counters.highestTier === 'P3') {
    tags.add('end_ordinary_life');
  }

  // 回旋镖与道德结局
  if (state.counters.boomerangRepeatCount >= 4) {
    tags.add('end_became_hated');
  }
  if (state.counters.boomerangBreakCount >= 4 && state.counters.boomerangRepeatCount <= 1) {
    tags.add('end_never_became_him');
    tags.add('end_best_boss');
  } else if (state.counters.boomerangBreakCount >= 3 && state.hidden.subordinateLoyalty >= 65) {
    tags.add('end_best_boss');
  }
  if (state.hidden.morality >= 82 && state.counters.helpedCount >= 6) {
    tags.add('end_good_person');
  }
  if (state.hidden.exploitation >= 65 && state.counters.boomerangRepeatCount >= 1) {
    tags.add('end_scapegoat');
  }
  if (state.flags.includes('flag_exposed_corruption') || state.counters.arbitrationWins >= 2) {
    tags.add('end_you_have_today');
    tags.add('end_law_protector');
  }

  // 财务与生活结局
  if (netWorth >= 8_000_000 && state.age <= 48) {
    tags.add('end_early_retire');
  }
  if (netWorth >= 3_000_000 && state.stats.sanity >= 65 && state.stats.happiness >= 65) {
    tags.add('end_sober_mind');
  }
  if (state.economy.mortgageBalance <= 0 && state.economy.housing === 'owned_apartment') {
    tags.add('end_debt_free');
  }
  if (state.economy.mortgageBalance >= 800_000 && netWorth < 1_200_000) {
    tags.add('end_mortgage_slave');
  }
  if (state.stats.health >= 70 && state.stats.happiness >= 72 && state.counters.overtimeHours <= 2200) {
    tags.add('end_slack_master');
  }
  if (state.counters.layoffCount >= 2) {
    tags.add('end_layoff_list');
  }
  if (state.counters.layoffCount >= 1 && state.flags.includes('flag_got_full_n_plus_1')) {
    tags.add('end_optimization_done');
  }
  if (state.counters.companyChanges >= 5) {
    tags.add('end_leave_here');
  }
  if (state.stats.family >= 78 && state.counters.missedFamilyMoments <= 2) {
    tags.add('end_my_own_life');
    tags.add('end_family_first');
  }
  if (state.counters.missedFamilyMoments >= 5 && state.economy.married) {
    tags.add('end_missed_years');
  }
  if (state.age >= 42 && isAtLeastRank(state.tier, 4) && state.counters.boomerangBreakCount >= 2 && state.stats.sanity >= 55) {
    tags.add('end_civil_grace');
  }
  if (state.stats.network >= 85 && state.counters.companyChanges >= 3) {
    tags.add('end_headhunter_darling');
  }
  if (state.economy.stockInvest >= 400_000 && netWorth < 400_000) {
    tags.add('end_chives_cut');
  }
  if (state.flags.includes('flag_back_to_hometown')) {
    tags.add('end_hometown_tea');
  }
  if (state.flags.includes('flag_restarted_fresh')) {
    tags.add('end_restart_life');
  }
  if (state.counters.evidenceCollected >= 6 && state.counters.arbitrationWins >= 1) {
    tags.add('end_evidence_keeper');
  }
  if (state.counters.helpedCount >= 5 && state.npcs.npc_xiaoyu && state.npcs.npc_xiaoyu.affinity >= 80) {
    tags.add('end_mentor_legacy');
  }
  if (highestRank >= 6 && state.hidden.bossSuspicion >= 65) {
    tags.add('end_palace_exit');
  }
  if (state.age >= 50 && state.stats.health >= 55 && state.stats.happiness >= 55) {
    tags.add('end_smooth_landing');
  }
  if (state.flags.includes('flag_iron_rice_bowl')) {
    tags.add('end_iron_bowl');
  }
  if (state.counters.boomerangRepeatCount === 0 && state.counters.boomerangBreakCount >= 5 && state.stats.sanity >= 70) {
    tags.add('end_hidden_awake');
  }
  if (tags.size === 0) {
    tags.add(highestRank >= 5 ? 'end_sober_mind' : 'end_ordinary_life');
  }

  return Array.from(tags).filter((id) => validIds.has(id));
}

export function buildEndingReport(
  state: GameState,
  allEndings: readonly EndingDef[],
  forcedEndingId?: string,
): EndingReport {
  const endingIds = evaluateEndings(state, allEndings, forcedEndingId);

  // 决定主结局优先级
  const priorityOrder = [
    forcedEndingId ?? '',
    'end_hidden_awake',
    'end_startup_ipo',
    'end_startup_acquired',
    'end_dream_bankrupt',
    'end_ceo_king',
    'end_tech_master',
    'end_never_became_him',
    'end_became_hated',
    'end_health_cost',
    'end_burnout_reset',
    'end_you_have_today',
    'end_early_retire',
    'end_best_boss',
    'end_new_venture',
    'end_vp_tower',
    'end_chief_architect',
    'end_company_is_home',
    'end_tea_cools',
    'end_my_own_life',
    'end_optimization_done',
    'end_layoff_list',
    'end_leave_here',
    'end_slack_master',
    'end_debt_free',
    'end_sober_mind',
    'end_ordinary_life',
  ];

  const primaryEndingId =
    priorityOrder.find((id) => id && endingIds.includes(id)) ?? endingIds[0] ?? 'end_ordinary_life';

  const netWorth = getNetWorth(state.economy);
  const rank = getTierRank(state.tier);

  const peerQuote =
    state.stats.peerRep >= 75
      ? '“跟 Ta 共事不用写三份留痕邮件，这年头很少见了。”'
      : state.stats.peerRep <= 35
        ? '“开会时说话很圆滑，出事时电话总是关机。”'
        : '“不坏，也不算特别好。一个在考勤机里活得很真实的人。”';

  const subordinateQuote =
    rank >= 4
      ? state.counters.boomerangRepeatCount >= 3
        ? '“Ta 训我们的时候，连停顿两秒再说‘为你好’的节奏都跟上上任一模一样。”'
        : state.counters.boomerangBreakCount >= 2
          ? '“至少周五六点之后，Ta 不会在群里发‘在吗，顺便看个东西’。”'
          : '“规矩该执行的都执行了，只是偶尔眼神会往窗外停很久。”'
      : '“没怎么管过人，但在工位上替大家挡过几次无意义的会议。”';

  const roastComment =
    state.counters.boomerangRepeatCount >= 4
      ? `22 岁你把领导的语录截屏发给室友骂了一晚上；${state.age} 岁你在会议室里一字不差地背了出来。恭喜，你毕业了。`
      : state.counters.boomerangBreakCount >= 4
        ? `你明明已经手里握着能把别人压得喘不过气的筹码，却还是选择了先让人回家吃顿热饭。在这个年代，这算一种奢侈。`
        : netWorth >= 5_000_000
          ? `账户数字终于不用数零了，但你还是会下意识在周日晚上 9 点检查一遍工作群有没有红点。`
          : state.stats.health <= 20
            ? `KPI 记住了你的交付，公司记住了你的成本，最后真正帮你扛完后半程的，只有急诊科的吊瓶和家人。`
            : `从尾号 ${state.economy.bankCardLast4} 里那 3,268 元出发，你走过了 ${state.counters.workYears} 年、换过 ${state.counters.companyChanges} 次工牌，最后带着 ${getTierLabel(state.counters.highestTier)} 的头衔推开了另一扇门。`;

  return {
    primaryEndingId,
    endingIds,
    finalAge: state.age,
    finalYear: state.year,
    finalMonth: state.month,
    highestTier: state.counters.highestTier,
    workYears: state.counters.workYears,
    totalIncome: state.economy.totalIncome,
    netWorth,
    overtimeHours: state.counters.overtimeHours,
    companyChanges: state.counters.companyChanges,
    layoffCount: state.counters.layoffCount,
    helpedCount: state.counters.helpedCount,
    betrayedCount: state.counters.betrayedCount,
    missedFamilyMoments: state.counters.missedFamilyMoments,
    boomerangRepeatCount: state.counters.boomerangRepeatCount,
    boomerangBreakCount: state.counters.boomerangBreakCount,
    peerQuote,
    subordinateQuote,
    roastComment,
    completedAtIso: new Date().toISOString(),
  };
}
