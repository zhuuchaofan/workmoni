import { describe, expect, it } from 'vitest';
import { dealTurnActions } from '../src/core/actions';
import { calculateMonthlyIncomeTax, calculateMonthlyPayroll, calculateMortgagePayment, calculateSeverance } from '../src/core/economy';
import { advanceAfterOutcome, chooseEventOption, createInitialGameState, performFreeTimeAction, rerollFreeTimeActions, skipActionsToEvent } from '../src/core/engine';
import { resolveDisputeWithEvidence } from '../src/core/evidence';
import { recomputeDerivedHiddenMetrics } from '../src/core/hiddenStats';
import { exportSaveJson, importSaveJson, migrateSave, SCHEMA_VERSION } from '../src/core/storage';
import { compareTier, isAtLeastTier, TIER_RANK } from '../src/core/tiers';
import { GAME_DATASET } from '../src/data/schema';

describe('核心仿真逻辑单元测试', () => {
  it('职级比较严格通过显式 TIER_RANK 数值索引，杜绝 ASCII 字符串比较 Bug', () => {
    expect('P3' >= 'M3').toBe(true); // 证明字符串比较会出错
    expect(compareTier('M3', 'P3')).toBeGreaterThan(0);
    expect(isAtLeastTier('P3', 'M3')).toBe(false);
    expect(isAtLeastTier('T5', 'M1')).toBe(true);
    expect(TIER_RANK.M5).toBeGreaterThan(TIER_RANK.M4);
    expect(TIER_RANK.T4).toBeGreaterThan(TIER_RANK.T3);
  });

  it('五险一金与 5000 元起征点月度 7 级累进个税计算准确', () => {
    expect(calculateMonthlyIncomeTax(0)).toBe(0);
    expect(calculateMonthlyIncomeTax(2000)).toBe(60); // 2000 * 3%
    expect(calculateMonthlyIncomeTax(10000)).toBe(790); // 10000 * 10% - 210

    const low = calculateMonthlyPayroll({
      year: 2024, month: 7, age: 22, companyName: '星跃互动', tier: 'P1', employed: true,
      baseSalary: 6000, housingFundRate: 0.07, perfBonus: 0, yearEndBonus: 0, overtimePay: 0,
      overtimeHours: 0, specialDeduction: 1500, rentOrMortgage: 1850, livingCost: 1600, otherExpense: 0,
      macroCycle: 'stable', isStartup: false, hasMajorChange: true,
    });
    expect(low.incomeTax).toBe(0);
    expect(low.netPay).toBeLessThan(low.grossPay);

    const high = calculateMonthlyPayroll({
      year: 2032, month: 12, age: 30, companyName: '瀚海科技', tier: 'M3', employed: true,
      baseSalary: 60000, housingFundRate: 0.12, perfBonus: 5000, yearEndBonus: 120000, overtimePay: 0,
      overtimeHours: 20, specialDeduction: 3000, rentOrMortgage: 7500, livingCost: 3000, otherExpense: 2600,
      macroCycle: 'boom', isStartup: false, hasMajorChange: true,
    });
    expect(high.pension).toBe(Math.round(35000 * 0.08)); // 封顶基数 35,000
    expect(high.incomeTax).toBeGreaterThan(10000);
    expect(high.comment.length).toBeGreaterThan(5);
  });

  it('30年房贷等额本息与 N+1 / 2N 赔偿金准确', () => {
    const monthly = calculateMortgagePayment(1_000_000, 0.036, 360);
    expect(monthly).toBeGreaterThan(4400);
    expect(monthly).toBeLessThan(4700);

    expect(calculateSeverance(15000, 24, 'N+1')).toBe(45000);
    expect(calculateSeverance(15000, 24, '2N')).toBe(60000);
    expect(calculateSeverance(15000, 24, 'none')).toBe(0);
  });

  it('隐藏属性演化与证据袋反制联动有效', () => {
    const state = createInitialGameState(
      { name: '测试员', gender: 'male', major: 'cs', familyBackground: 'small_town', personality: 'pragmatic' },
      GAME_DATASET,
      42,
    );
    state.employed = true;
    state.tier = 'P3';
    state.age = 38;
    state.hidden.exploitation = 75;
    state.stats.competence = 88;
    state.stats.bossApproval = 30;
    state.flags.push('contacted_headhunter_recently');
    recomputeDerivedHiddenMetrics(state);
    expect(state.hidden.bossSuspicion).toBeGreaterThan(25);
    expect(state.hidden.scapegoatRisk).toBeGreaterThan(30);

    // 无证据仲裁败诉
    const noEv = resolveDisputeWithEvidence(state, 'arbitration');
    expect(noEv.severanceMode).toBe('none');

    // 加入强证据反杀 2N
    state.evidence.push(
      {
        id: 'e1', kind: 'email_cc', title: '抄送邮件', summary: 'x', companyId: state.companyId,
        companyName: state.companyName, year: 2026, month: 1, power: 30, tags: ['pip', 'arbitration'], sourceEventId: 'ev1',
      },
      {
        id: 'e2', kind: 'audio_memo', title: '录音', summary: 'x', companyId: state.companyId,
        companyName: state.companyName, year: 2026, month: 2, power: 32, tags: ['pip', 'arbitration'], sourceEventId: 'ev2',
      },
    );
    const withEv = resolveDisputeWithEvidence(state, 'arbitration');
    expect(withEv.outcome).toBe('counter_win');
    expect(withEv.severanceMode).toBe('2N');
  });

  it('存档迁移、旧档自愈防回退与 JSON 导入导出保持数据完整', () => {
    const state = createInitialGameState(
      { name: '存档侠', gender: 'female', major: 'finance', familyBackground: 'working_class', personality: 'cautious' },
      GAME_DATASET,
      99,
    );
    const json = exportSaveJson(state);
    const imported = importSaveJson(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.schemaVersion).toBe(SCHEMA_VERSION);
      expect(imported.state.profile.name).toBe('存档侠');
      expect(imported.state.economy.cash).toBe(6268);
    }

    // 模拟 V1/旧 V2 存档缺字段且 seenEvents 未记录第一天事件
    const v1Legacy = {
      profile: state.profile,
      stats: state.stats,
      economy: { ...state.economy, monthsAtCurrentCompany: 3 },
      employed: true,
      tier: 'P2',
      turn: 4,
      seenEvents: [],
    };
    const migrated = migrateSave(v1Legacy);
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(2);
    expect(Array.isArray(migrated!.delayedQueue)).toBe(true);
    expect(migrated!.seenEvents).toContain('ev_onb_01_first_interview');
    expect(migrated!.seenEvents).toContain('ev_onb_02_offer_talk');
    expect(migrated!.seenEvents).toContain('ev_onb_05_flat_family');
    expect(migrated!.availableActions.length).toBe(6);
  });

  it('入职后连续推进 40 回合绝不再抽到第一天/求职 P0/重复入职事件', () => {
    let state = createInitialGameState(
      { name: '时序校验', gender: 'male', major: 'cs', familyBackground: 'small_town', personality: 'pragmatic' },
      GAME_DATASET,
      2026,
    );
    expect(state.currentEventId).toBe('ev_onb_01_first_interview');
    expect(state.seenEvents).toContain('ev_onb_01_first_interview');

    // 第一场面试 -> 谈薪 -> 入职第一天
    state = chooseEventOption(state, 'c1', GAME_DATASET);
    state = advanceAfterOutcome(state, GAME_DATASET);
    expect(state.currentEventId).toBe('ev_onb_02_offer_talk');

    state = chooseEventOption(state, 'c1', GAME_DATASET);
    state = advanceAfterOutcome(state, GAME_DATASET);
    expect(state.currentEventId).toBe('ev_onb_05_flat_family');

    state = chooseEventOption(state, 'c2', GAME_DATASET);
    state = advanceAfterOutcome(state, GAME_DATASET);

    const forbiddenAfterOnboarding = new Set([
      'ev_onb_01_first_interview',
      'ev_onb_02_offer_talk',
      'ev_onb_03_free_test',
      'ev_onb_05_flat_family',
      'ev_onb_06_soe_exam',
      'ev_onb_15_dorm_goodbye',
    ]);

    for (let turn = 0; turn < 40 && state.phase !== 'ended'; turn++) {
      if (state.phase === 'action') {
        const firstAct = state.availableActions[0];
        if (firstAct) {
          state = performFreeTimeAction(state, firstAct, GAME_DATASET);
        }
        if (state.phase === 'action') {
          state = skipActionsToEvent(state, GAME_DATASET);
        }
      }
      if (state.phase === 'event') {
        expect(forbiddenAfterOnboarding.has(state.currentEventId ?? '')).toBe(false);
        const ev = GAME_DATASET.events.find((e) => e.id === state.currentEventId);
        expect(ev).toBeDefined();
        state = chooseEventOption(state, ev!.choices[0].id, GAME_DATASET);
      }
      if (state.phase === 'outcome') {
        state = advanceAfterOutcome(state, GAME_DATASET);
      }
    }
  });

  it('动态行动手牌随待业/基层/管理/专家/创业及婚育房贷演化，且换一批正常刷新', () => {
    const base = createInitialGameState(
      { name: '手牌测试', gender: 'female', major: 'mgmt', familyBackground: 'middle_class', personality: 'ambitious' },
      GAME_DATASET,
      777,
    );
    // P0 待业
    const jobActions = new Set(['polish_resume', 'mock_interview', 'ask_alumni', 'gig_transition', 'cheap_meal_prep']);
    expect(base.availableActions.length).toBe(6);
    expect(base.availableActions.some((id) => jobActions.has(id))).toBe(true);

    // 换一批安排
    const actionState = { ...structuredClone(base), phase: 'action' as const };
    const before = [...actionState.availableActions];
    const rerolled = rerollFreeTimeActions(actionState);
    expect(rerolled.rerollActionsLeft).toBe(0);
    expect(rerolled.availableActions.length).toBe(6);
    expect(rerolled.availableActions).not.toEqual(before);

    // 管理线 M2 + 已婚有娃 + 房贷
    const mgmtState = structuredClone(actionState);
    mgmtState.employed = true;
    mgmtState.tier = 'M2';
    mgmtState.economy.married = true;
    mgmtState.economy.hasChild = true;
    mgmtState.economy.mortgageBalance = 800000;
    mgmtState.economy.cash = 100000;
    const mgmtPool = dealTurnActions(mgmtState, [], 6);
    const mgmtCore = new Set(['one_on_one', 'cut_useless_meetings', 'cross_dept_alliance', 'talent_poach', 'board_narrative', 'office_politics', 'weekly_ppt_polish']);
    expect(mgmtPool.some((id) => mgmtCore.has(id))).toBe(true);
    expect(mgmtPool.every((id) => !jobActions.has(id))).toBe(true);

    // 专家线 T4
    const expState = structuredClone(mgmtState);
    expState.tier = 'T4';
    const expPool = dealTurnActions(expState, [], 6);
    expect(expPool.some((id) => ['pay_tech_debt', 'write_tech_column', 'arch_workshop', 'industry_closed_salon', 'automate', 'upskill'].includes(id))).toBe(true);

    // 创业线 S
    const stState = structuredClone(mgmtState);
    stState.tier = 'S';
    stState.economy.startup.active = true;
    const stPool = dealTurnActions(stState, [], 6);
    expect(stPool.some((id) => ['pitch_vc_roadshow', 'founder_close_deal', 'chase_client_payment', 'trim_company_burn', 'late_bbq_team'].includes(id))).toBe(true);
  });
});
