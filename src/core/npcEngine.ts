import { nextFloat } from './rng';
import { getTierRank } from './tiers';
import type { CareerTier, CompanyTemplate, GameState, NpcMemoryEntry, NpcState, NpcTemplate } from './types';

export function initNpcStates(templates: readonly NpcTemplate[], companies: readonly CompanyTemplate[]): Record<string, NpcState> {
  const companyMap = new Map(companies.map((c) => [c.id, c.name]));
  const result: Record<string, NpcState> = {};
  for (const tpl of templates) {
    result[tpl.id] = {
      id: tpl.id,
      currentRole: tpl.roleTitle,
      currentCompanyName: companyMap.get(tpl.initialCompanyId) ?? tpl.initialCompanyId,
      currentTier: tpl.initialTier,
      status: 'active',
      married: tpl.id === 'npc_mom' || tpl.id === 'npc_dad' || tpl.id === 'npc_liu_jie' || tpl.id === 'npc_landlord',
      affinity: tpl.initialAffinity,
      memories: [],
    };
  }
  return result;
}

export function addNpcMemory(
  state: GameState,
  npcId: string,
  entry: Omit<NpcMemoryEntry, 'year' | 'month'>,
  affinityDelta = 0,
): void {
  const npc = state.npcs[npcId];
  if (!npc) return;
  npc.memories.push({
    ...entry,
    year: state.year,
    month: state.month,
  });
  npc.affinity = Math.max(0, Math.min(100, Math.round(npc.affinity + affinityDelta)));
}

export function hasPositiveMemory(state: GameState, npcId: string): boolean {
  const npc = state.npcs[npcId];
  if (!npc) return false;
  return npc.memories.some((m) => m.sentiment === 'helped' || m.sentiment === 'favored') || npc.affinity >= 70;
}

export function hasNegativeMemory(state: GameState, npcId: string): boolean {
  const npc = state.npcs[npcId];
  if (!npc) return false;
  return npc.memories.some((m) => m.sentiment === 'harmed' || m.sentiment === 'blamed') || npc.affinity <= 30;
}

const ROLE_EVOLUTION: Record<string, { minAge: number; role: string; company: string; tier: CareerTier; status: NpcState['status']; note: string }[]> = {
  npc_xiaoyu: [
    { minAge: 25, role: '高级产品经理', company: '极光智算', tier: 'P3', status: 'jumped', note: '林小雨跳槽去了极光智算，朋友圈发了一张工牌照。' },
    { minAge: 30, role: '甲方产品总监', company: '诺维斯华东区', tier: 'M3', status: 'promoted', note: '当年那个被你带过（或冷落过）的实习生林小雨，现在坐在了甲方评审席主位。' },
  ],
  npc_wang_boss: [
    { minAge: 29, role: '高级总监', company: '瀚海科技', tier: 'M3', status: 'promoted', note: '王建国凭着一份“降本增效闭环图”升任高级总监。' },
    { minAge: 36, role: '独立顾问 / 创业中', company: '建国咨询工作室', tier: 'S', status: 'laid_off', note: '王建国在组织架构调整里“主动毕业”，头像换成了山水画，简介写着“数字化战略顾问”。' },
  ],
  npc_zhangwei: [
    { minAge: 30, role: '资深摸鱼专员', company: '华信数科', tier: 'P3', status: 'jumped', note: '老油条张伟上岸了更稳的华信数科，五点半准时熄屏。' },
    { minAge: 38, role: '外包团队驻场经理', company: '华信数科', tier: 'M1', status: 'active', note: '张伟依然在职场里安稳地漂着，发际线没变，保温杯换了第三个。' },
  ],
  npc_zhao_juan: [
    { minAge: 27, role: '业务小组长', company: '瀚海科技', tier: 'M1', status: 'promoted', note: '卷王赵鹏靠连续两年凌晨两点发总结拿下了 M1。' },
    { minAge: 33, role: '住院休养 / 转岗中', company: '瀚海科技', tier: 'M2', status: 'hospitalized', note: '赵鹏在一次大促复盘会后被 120 拉走，查出严重胃出血。' },
  ],
  npc_chen_arch: [
    { minAge: 30, role: '自由技术顾问', company: '独立执业', tier: 'T4', status: 'laid_off', note: '38 岁那年，陈默的名字还是出现在了优化名单里。他收拾了三年的书，没多说一句话。' },
  ],
  npc_he_xiaochuan: [
    { minAge: 31, role: '资深工程师', company: '极光智算', tier: 'P3', status: 'jumped', note: '当年那个问你“为什么需求又改了”的何小川，如今自己带起了两个实习生。' },
    { minAge: 36, role: '研发负责人', company: '竞对公司', tier: 'M2', status: 'promoted', note: '何小川成了竞对的研发负责人，在行业峰会上跟你擦肩而过。' },
  ],
  npc_liu_jie: [
    { minAge: 29, role: '行政内勤专员', company: '宏达实业', tier: 'P2', status: 'jumped', note: '刘姐生完二胎后为了接送孩子，转去了离家两站的传统民企。' },
  ],
};

/**
 * 随玩家年龄推进 NPC 职业与人生轨迹，形成真实的世界流动感。
 */
export function evolveNpcsForTurn(state: GameState): void {
  const rank = getTierRank(state.tier);
  let rng = state.rngState;

  for (const [npcId, rules] of Object.entries(ROLE_EVOLUTION)) {
    const npc = state.npcs[npcId];
    if (!npc) continue;
    for (const rule of rules) {
      const flagKey = `npc_evo_${npcId}_${rule.minAge}`;
      if (state.age >= rule.minAge && !state.flags.includes(flagKey)) {
        npc.currentRole = rule.role;
        npc.currentCompanyName = rule.company;
        npc.currentTier = rule.tier;
        npc.status = rule.status;
        state.flags.push(flagKey);
        state.timeline.push({
          year: state.year,
          month: state.month,
          age: state.age,
          category: 'life',
          text: rule.note,
        });
        state.moments.unshift({
          id: `mom_evo_${npcId}_${state.year}_${state.month}`,
          authorNpcId: npcId,
          authorName: rule.company,
          authorRole: rule.role,
          text:
            npcId === 'npc_wang_boss' && rule.status === 'laid_off'
              ? '感恩平台九年培养，下一段旅程拥抱更多不确定性。喝茶约起。'
              : npcId === 'npc_xiaoyu' && rule.minAge === 30
                ? '十年一晃，当年写的第一份 PRD 还在网盘里。现在换我坐对面听方案了。'
                : npcId === 'npc_chen_arch'
                  ? '电脑已交回，显示器支架归自己。天气真好。'
                  : rule.note,
          year: state.year,
          month: state.month,
          likes: 12 + Math.floor((nextFloat(rng).value) * 30),
          likedByPlayer: false,
          comments: [],
        });
        rng = nextFloat(rng).state;
        break;
      }
    }
  }

  // 偶发婚姻变化
  const marryRoll = nextFloat(rng);
  rng = marryRoll.state;
  if (state.age >= 29 && marryRoll.value < 0.08 && !state.npcs.npc_xuming?.married && state.npcs.npc_xuming) {
    state.npcs.npc_xuming.married = true;
    state.moments.unshift({
      id: `mom_marry_xuming_${state.year}_${state.month}`,
      authorNpcId: 'npc_xuming',
      authorName: '许明',
      authorRole: state.npcs.npc_xuming.currentRole,
      text: '领证了。没办大酒席，把预算拿去提前还了点房贷。',
      year: state.year,
      month: state.month,
      likes: 41,
      likedByPlayer: false,
      comments: [],
    });
  }

  // 老下属随玩家高位略微变动
  if (rank >= 6 && state.npcs.npc_he_xiaochuan && state.npcs.npc_he_xiaochuan.affinity >= 75) {
    state.npcs.npc_he_xiaochuan.status = 'active';
  }

  state.rngState = rng;
}
