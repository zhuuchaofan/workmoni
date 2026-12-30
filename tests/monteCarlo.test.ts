import { describe, expect, it } from 'vitest';
import { advanceAfterOutcome, applyToJobOffer, chooseEventOption, createInitialGameState, performFreeTimeAction, requestPromotionFromPhone, skipActionsToEvent, startStartupFromPhone } from '../src/core/engine';
import { getVisibleChoices } from '../src/core/storyletScheduler';
import { getTierRank } from '../src/core/tiers';
import { GAME_DATASET } from '../src/data/schema';
import type { FreeTimeActionId, GameState, Personality } from '../src/core/types';

type Strategy = 'mgmt' | 'expert' | 'startup' | 'slacker' | 'balanced';

function assertNoNaN(state: GameState): void {
  for (const [k, v] of Object.entries(state.stats)) {
    if (!Number.isFinite(v)) throw new Error(`NaN in stats.${k}`);
  }
  for (const [k, v] of Object.entries(state.hidden)) {
    if (!Number.isFinite(v)) throw new Error(`NaN in hidden.${k}`);
  }
  if (!Number.isFinite(state.economy.cash)) throw new Error('NaN in economy.cash');
  if (!Number.isFinite(state.economy.mortgageBalance)) throw new Error('NaN in mortgageBalance');
  if (!Number.isFinite(state.economy.monthlyBaseSalary)) throw new Error('NaN in monthlyBaseSalary');
}

function chooseActionForStrategy(state: GameState, strat: Strategy, seed: number): FreeTimeActionId | null {
  const candidates = state.availableActions.filter((id) => !state.actionsTakenThisTurn.includes(id));
  if (candidates.length === 0) return null;

  const pickPreferred = (prefs: readonly FreeTimeActionId[]) => prefs.find((p) => candidates.includes(p)) ?? candidates[0];

  const highStress = seed % 11 === 0;
  const healFloor = highStress ? 15 : 55;
  if (state.stats.health < healFloor) {
    return pickPreferred(['fitness_checkup', 'slack_recover', 'cheap_meal_prep']);
  }
  if (state.stats.sanity < healFloor) {
    return pickPreferred(['night_river_walk', 'slack_recover', 'spouse_cook_together', 'romance_date', 'pantry_gossip']);
  }
  switch (strat) {
    case 'mgmt':
      return pickPreferred(['board_narrative', 'cross_dept_alliance', 'talent_poach', 'one_on_one', 'office_politics', 'weekly_ppt_polish', 'headhunter_network', 'polish_resume']);
    case 'expert':
      return pickPreferred(['pay_tech_debt', 'industry_closed_salon', 'write_tech_column', 'arch_workshop', 'upskill', 'automate', 'polish_resume']);
    case 'startup':
      return pickPreferred(['founder_close_deal', 'chase_client_payment', 'pitch_vc_roadshow', 'trim_company_burn', 'late_bbq_team', 'side_hustle', 'gig_transition', 'headhunter_network']);
    case 'slacker':
      return pickPreferred(['slack_recover', 'night_river_walk', 'kid_weekend_park', 'spouse_cook_together', 'romance_date', 'pantry_gossip', 'fitness_checkup']);
    case 'balanced':
      return pickPreferred(['gather_evidence', 'study_labor_arbitration', 'upskill', 'parents_care_call', 'prepay_mortgage_chunk', 'fitness_checkup']);
  }
}

describe('200 局种子化蒙特卡洛仿真平衡测试', () => {
  it('零 NaN、零死循环、零死选项，中后期可达，M5/T5/S 均可实现，18+ 结局标签，高频回旋镖', { timeout: 30000 }, () => {
    const strategies: Strategy[] = ['mgmt', 'expert', 'startup', 'slacker', 'balanced'];
    const personalities: Personality[] = ['ambitious', 'pragmatic', 'cautious', 'slacker', 'idealistic'];

    let earlyCollapseCount = 0;
    let reachedM5 = false;
    let reachedT5 = false;
    let reachedStartupSuccess = false;
    let totalBoomerangHits = 0;
    const endingTags = new Set<string>();

    for (let seed = 1; seed <= 200; seed++) {
      const strat = strategies[(seed - 1) % strategies.length];
      const pers = personalities[(seed - 1) % personalities.length];

      let state = createInitialGameState(
        {
          name: `仿真${seed}`,
          gender: seed % 2 === 0 ? 'female' : 'male',
          major: strat === 'expert' ? 'cs' : strat === 'mgmt' ? 'mgmt' : 'finance',
          familyBackground: seed % 4 === 0 ? 'middle_class' : 'small_town',
          personality: pers,
        },
        GAME_DATASET,
        seed * 7919,
      );

      let safety = 0;
      let startupLaunched = false;

      while (state.phase !== 'ended' && safety < 450) {
        safety += 1;
        assertNoNaN(state);

        // 若被裁员待业，像真实玩家一样通过手机招聘软件重新入职
        if (!state.employed && state.tier !== 'P0' && state.jobOffers.length > 0 && !state.economy.startup.active) {
          const validOffer = state.jobOffers.find((o) => !o.requiresNetwork || state.stats.network >= o.requiresNetwork);
          if (validOffer) {
            state = applyToJobOffer(state, validOffer.id, GAME_DATASET).state;
          }
        }

        // 策略驱动创业尝试
        if (strat === 'startup' && !startupLaunched && state.age >= 27 && state.economy.cash >= 85000 && !state.economy.startup.active) {
          const r = startStartupFromPhone(state, `星火科技${seed}`);
          state = r.state;
          startupLaunched = true;
        }

        // 策略驱动主动晋升申请
        if (state.employed && state.turn % 4 === 0 && !state.economy.startup.active) {
          if (strat === 'mgmt' && getTierRank(state.tier) >= 2 && getTierRank(state.tier) < 8) {
            state = requestPromotionFromPhone(state, GAME_DATASET, 'management').state;
          } else if (strat === 'expert' && getTierRank(state.tier) >= 2 && getTierRank(state.tier) < 6) {
            state = requestPromotionFromPhone(state, GAME_DATASET, 'expert').state;
          }
        }

        if (state.phase === 'action') {
          let actGuard = 0;
          while (state.phase === 'action' && state.actionPointsLeft > 0 && actGuard < 4) {
            actGuard += 1;
            const act = chooseActionForStrategy(state, strat, seed);
            if (!act) {
              state = skipActionsToEvent(state, GAME_DATASET);
              break;
            }
            const next = performFreeTimeAction(state, act, GAME_DATASET);
            if (next === state) {
              state = skipActionsToEvent(state, GAME_DATASET);
              break;
            }
            state = next;
          }
          if (state.phase === 'action') {
            state = skipActionsToEvent(state, GAME_DATASET);
          }
        } else if (state.phase === 'event') {
          const ev = GAME_DATASET.events.find((e) => e.id === state.currentEventId);
          expect(ev).toBeDefined();
          const choices = getVisibleChoices(state, ev!);
          expect(choices.length).toBeGreaterThan(0);

          let picked = choices[seed % choices.length];
          if (ev!.boomerangMirrorOf) {
            picked = choices[seed % 2 === 0 ? 0 : 1] ?? choices[0];
          } else if (strat === 'mgmt') {
            picked = choices.find((c) => c.text.includes('管理') || c.text.includes('M1')) ?? choices[0];
          } else if (strat === 'expert') {
            picked = choices.find((c) => c.text.includes('专家') || c.text.includes('T3')) ?? choices[0];
          } else if (strat === 'startup') {
            picked = choices.find((c) => c.text.includes('收购') || c.text.includes('上市') || c.text.includes('创业')) ?? choices[0];
          }

          state = chooseEventOption(state, picked.id, GAME_DATASET);
        } else if (state.phase === 'outcome') {
          state = advanceAfterOutcome(state, GAME_DATASET);
        }
      }

      assertNoNaN(state);
      if (safety >= 450) {
        console.error('STUCK:', { seed, strat, age: state.age, year: state.year, month: state.month, day: state.day, tier: state.tier, employed: state.employed, phase: state.phase, event: state.currentEventId, turn: state.turn });
      }
      expect(safety).toBeLessThan(450);
      expect(state.phase).toBe('ended');
      expect(state.endingReport).not.toBeNull();

      if (state.age < 32 && (state.stats.health <= 0 || state.stats.sanity <= 0)) {
        earlyCollapseCount += 1;
      }
      if (state.counters.highestTier === 'M5') reachedM5 = true;
      if (state.counters.highestTier === 'T5') reachedT5 = true;
      if (['profitable', 'acquired', 'ipo'].includes(state.economy.startup.stage)) {
        reachedStartupSuccess = true;
      }
      totalBoomerangHits += state.counters.boomerangRepeatCount + state.counters.boomerangBreakCount;
      for (const id of state.endingReport!.endingIds) {
        endingTags.add(id);
      }
    }

    const collapseRate = earlyCollapseCount / 200;
    console.log(
      `蒙特卡洛 200 局报告: 32岁前崩溃=${(collapseRate * 100).toFixed(1)}%, M5=${reachedM5}, T5=${reachedT5}, 创业成功=${reachedStartupSuccess}, 结局标签数=${endingTags.size}, 回旋镖触发总次数=${totalBoomerangHits}`,
    );

    expect(collapseRate).toBeLessThanOrEqual(0.3);
    expect(reachedM5).toBe(true);
    expect(reachedT5).toBe(true);
    expect(reachedStartupSuccess).toBe(true);
    expect(endingTags.size).toBeGreaterThanOrEqual(18);
    expect(totalBoomerangHits).toBeGreaterThanOrEqual(250);
  });
});
