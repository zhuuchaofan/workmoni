import { calculateMortgagePayment, sanitizeMoney } from './economy';
import { createEvidenceFromDraft } from './evidence';
import { applyHiddenDelta, applyVisibleDelta, clamp } from './hiddenStats';
import { pick, weightedPick } from './rng';
import { getTierRank, getTrack } from './tiers';
import type { FreeTimeActionDef, FreeTimeActionId, GameState } from './types';

export interface ContextualActionSpec extends FreeTimeActionDef {
  isEligible: (state: GameState) => boolean;
  getWeight: (state: GameState) => number;
  apply: (state: GameState, refreshJobs: (s: GameState) => void) => string;
}

function pickLine(state: GameState, lines: readonly string[]): string {
  const step = pick(state.rngState, lines);
  state.rngState = step.state;
  return step.value;
}

export const ACTION_SPECS: readonly ContextualActionSpec[] = [
  // ============ 待业求职期专属 (5) ============
  {
    id: 'polish_resume',
    label: '精修简历关键词',
    subtitle: '把打杂润色成闭环，重新撒网投递',
    badge: '求职',
    group: 'core',
    icon: 'book',
    energyCost: 1,
    moneyCost: 0,
    tags: ['jobsearch', 'competence'],
    isEligible: (s) => !s.employed && !s.economy.startup.active,
    getWeight: () => 24,
    apply: (s, refreshJobs) => {
      applyVisibleDelta(s.stats, { competence: 4, communication: 3, sanity: -1 });
      refreshJobs(s);
      return pickLine(s, [
        '把“协助写文档”改成“主导核心流程标准化建设”，HR 的已读速度确实快了两秒。',
        '重新对齐了招聘 JD 里的关键词，手机招聘软件刷出了一批新坑位。',
      ]);
    },
  },
  {
    id: 'mock_interview',
    label: '刷面经练谈薪话术',
    subtitle: '面对“你最大缺点是什么”不再发懵',
    badge: '求职',
    group: 'core',
    icon: 'radar',
    energyCost: 1,
    moneyCost: 0,
    tags: ['jobsearch', 'communication'],
    isEligible: (s) => !s.employed && !s.economy.startup.active,
    getWeight: () => 20,
    apply: (s) => {
      applyVisibleDelta(s.stats, { communication: 6, sanity: 3 });
      applyHiddenDelta(s.hidden, { deterrence: 5 });
      return pickLine(s, [
        '对着镜子把期望薪资念了五遍，声音终于不再像借钱时那么发虚。',
        '记住了三句反问面试官的话，至少下一场不会全程被人按着压价。',
      ]);
    },
  },
  {
    id: 'ask_alumni',
    label: '找校友/前同事探内推',
    subtitle: '绕开冷冰冰的简历初筛黑洞',
    badge: '求职',
    group: 'core',
    icon: 'users',
    energyCost: 1,
    moneyCost: 60,
    tags: ['jobsearch', 'network'],
    isEligible: (s) => !s.employed && !s.economy.startup.active,
    getWeight: () => 22,
    apply: (s, refreshJobs) => {
      applyVisibleDelta(s.stats, { network: 7, communication: 3 });
      refreshJobs(s);
      return pickLine(s, [
        '请老熟人喝了杯热拿铁，他说：“先别走官网，我把你简历直接拍到用人主管桌子上。”',
        '在校友群里捞到了两个还没挂出来的急招坑位，招聘列表已更新。',
      ]);
    },
  },
  {
    id: 'gig_transition',
    label: '跑日结兼职挣饭钱',
    subtitle: '先把房租和下个月的饭碗稳住',
    badge: '过渡',
    group: 'flex',
    icon: 'coin',
    energyCost: 1,
    moneyCost: 0,
    tags: ['money'],
    isEligible: (s) => !s.employed && !s.economy.startup.active,
    getWeight: (s) => (s.economy.cash < 15000 ? 28 : 14),
    apply: (s) => {
      const gain = 900 + Math.round((s.stats.competence * 8 + s.stats.communication * 4) * 0.7);
      s.economy.cash = sanitizeMoney(s.economy.cash + gain);
      s.economy.totalIncome += gain;
      applyVisibleDelta(s.stats, { health: -3, sanity: -1 });
      return `临时接了个日结活动/外包活，实收 ¥${gain.toLocaleString()}，下顿饭有着落了。`;
    },
  },
  {
    id: 'cheap_meal_prep',
    label: '蹲打折菜自己炖一锅',
    subtitle: '晚上八点半的超市才是最真实的江湖',
    badge: '省钱',
    group: 'life',
    icon: 'coffee',
    energyCost: 1,
    moneyCost: 40,
    tags: ['recover', 'health'],
    isEligible: (s) => !s.employed && !s.economy.startup.active,
    getWeight: (s) => (s.economy.cash < 20000 ? 20 : 12),
    apply: (s) => {
      applyVisibleDelta(s.stats, { health: 6, sanity: 6, happiness: 4 });
      return pickLine(s, [
        '抢到了半价番茄和牛腩边角料，热气腾腾吃完整个人踏实了一半。',
        '花四十块管够三天午饭，顺便戒掉了油腻外卖。',
      ]);
    },
  },

  // ============ 基层与通用打工人 (8) ============
  {
    id: 'upskill',
    label: '啃业务文档与源码',
    subtitle: '换一点带得走的硬底牌',
    badge: '充电',
    group: 'core',
    icon: 'book',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['competence', 'kpi'],
    isEligible: (s) => s.employed && !s.economy.startup.active,
    getWeight: (s) => (getTierRank(s.tier) <= 3 || getTrack(s.tier) === 'expert' ? 24 : 12),
    apply: (s) => {
      applyVisibleDelta(s.stats, { competence: 6, sanity: -1 });
      applyHiddenDelta(s.hidden, { replaceability: -3 });
      s.kpi = Math.round(clamp(s.kpi + 5, 0, 100));
      return pickLine(s, [
        '你在灯下啃完两份核心文档，终于看懂了前任埋下的三处坑。',
        '顺着日志摸清了整套核心链路，下周评审心里有底了。',
      ]);
    },
  },
  {
    id: 'automate',
    label: '偷偷写自动化小脚本',
    subtitle: '把两小时杂活压成三分钟（别声张）',
    badge: '提效',
    group: 'core',
    icon: 'code',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['competence', 'script'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTierRank(s.tier) <= 4,
    getWeight: (s) => (getTrack(s.tier) === 'expert' || getTierRank(s.tier) <= 3 ? 20 : 10),
    apply: (s) => {
      applyVisibleDelta(s.stats, { competence: 6, health: 2, sanity: 4 });
      applyHiddenDelta(s.hidden, { replaceability: -5, exploitation: 2 });
      if (!s.flags.includes('flag_wrote_script')) s.flags.push('flag_wrote_script');
      return pickLine(s, [
        '脚本跑通那一刻，你决定定时在 17:45 发邮件，绝不让领导觉得你很闲。',
        '每天多出两小时喘气时间，记得把源码备份在自己的 U 盘里。',
      ]);
    },
  },
  {
    id: 'weekly_ppt_polish',
    label: '精修周报与汇报图表',
    subtitle: '干得好不如把曲线画得陡',
    badge: '向上',
    group: 'core',
    icon: 'payslip',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['management', 'kpi'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTierRank(s.tier) <= 5,
    getWeight: (s) => (getTrack(s.tier) === 'management' ? 20 : 14),
    apply: (s) => {
      applyVisibleDelta(s.stats, { bossApproval: 6, communication: 4, peerRep: -1 });
      s.kpi = Math.round(clamp(s.kpi + 4, 0, 100));
      return pickLine(s, [
        '把“做了三个小页面”改写成“打通全链路转化闭环”，领导果然回了点赞。',
        '配色换成了性冷淡深蓝，连原本平平无奇的数据都显得像战略拐点。',
      ]);
    },
  },
  {
    id: 'pantry_gossip',
    label: '茶水间摸鱼听八卦',
    subtitle: '比全员邮件早两周知道风向',
    badge: '风声',
    group: 'flex',
    icon: 'coffee',
    energyCost: 1,
    moneyCost: 30,
    requiresEmployed: true,
    tags: ['peer', 'sanity'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTierRank(s.tier) <= 5,
    getWeight: () => 15,
    apply: (s) => {
      applyVisibleDelta(s.stats, { peerRep: 5, sanity: 5, network: 3 });
      applyHiddenDelta(s.hidden, { scapegoatRisk: -4 });
      return pickLine(s, [
        '接杯温水的功夫，顺便打听出了下季度哪个业务线要背锅、哪个要发钱。',
        '听老员工复盘完三年前的派系大戏，心里突然对眼前的破事没那么气了。',
      ]);
    },
  },
  {
    id: 'gather_evidence',
    label: '整理抄送邮件与底稿',
    subtitle: '备份截图与原始文档，关键时刻能救命',
    badge: '留痕',
    group: 'flex',
    icon: 'folder',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['evidence'],
    isEligible: (s) => s.employed && !s.economy.startup.active,
    getWeight: (s) => (s.hidden.scapegoatRisk >= 35 || s.companyStatus === 'cost_cutting' || s.companyStatus === 'crisis' ? 26 : 15),
    apply: (s) => {
      const evId = `ev_auto_${s.turn}_${s.evidence.length}`;
      s.evidence.push(
        createEvidenceFromDraft(
          s,
          {
            id: evId,
            kind: 'email_cc',
            title: `${s.year}.${s.month} 工作留痕与排期归档`,
            summary: '备份了需求变更抄送邮件、工时打卡截图与关键口头指令确认。',
            power: 16,
            tags: ['blame', 'pip', 'transfer', 'arbitration'],
          },
          'action_gather_evidence',
        ),
      );
      s.counters.evidenceCollected += 1;
      applyHiddenDelta(s.hidden, { deterrence: 6, scapegoatRisk: -6 });
      applyVisibleDelta(s.stats, { sanity: 2 });
      return '你把近期口头要求整理成邮件抄送自己，顺手存进云端证据袋。';
    },
  },
  {
    id: 'headhunter_network',
    label: '私联猎头探外部身价',
    subtitle: '更新简历，看看外面行情到底如何',
    badge: '退路',
    group: 'flex',
    icon: 'radar',
    energyCost: 1,
    moneyCost: 0,
    tags: ['network', 'jobs'],
    isEligible: (s) => s.employed && !s.economy.startup.active,
    getWeight: (s) => (s.economy.monthsAtCurrentCompany >= 12 ? 20 : 12),
    apply: (s, refreshJobs) => {
      applyVisibleDelta(s.stats, { network: 6, communication: 3 });
      applyHiddenDelta(s.hidden, { bossSuspicion: 4 });
      if (!s.flags.includes('contacted_headhunter_recently')) s.flags.push('contacted_headhunter_recently');
      refreshJobs(s);
      return '和两位猎头喝了杯咖啡。知道自己外面值多少钱后，开会腰杆都直了点。';
    },
  },
  {
    id: 'side_hustle',
    label: '熬夜接私单搞副业',
    subtitle: '透支睡眠换现金，缓一缓账单焦虑',
    badge: '外快',
    group: 'flex',
    icon: 'coin',
    energyCost: 1,
    moneyCost: 0,
    tags: ['money'],
    isEligible: (s) => !s.economy.startup.active,
    getWeight: (s) => (s.economy.cash < 50000 || s.economy.mortgageBalance > 0 ? 18 : 11),
    apply: (s) => {
      const income = 1300 + getTierRank(s.tier) * 650 + Math.round(s.stats.competence * 18);
      s.economy.cash = sanitizeMoney(s.economy.cash + income);
      s.economy.totalIncome += income;
      applyVisibleDelta(s.stats, { health: -3, sanity: -2, competence: 2 });
      return `熬了两个半夜把急单交出去，实收 ¥${income.toLocaleString()}，黑眼圈也跟着深了一圈。`;
    },
  },
  {
    id: 'office_politics',
    label: '参加圈子应酬站队',
    subtitle: '酒桌三句真话十句官话，换点人情',
    badge: '饭局',
    group: 'core',
    icon: 'users',
    energyCost: 1,
    moneyCost: 420,
    requiresEmployed: true,
    tags: ['politics', 'management'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTierRank(s.tier) >= 2,
    getWeight: (s) => (getTrack(s.tier) === 'management' ? 24 : 11),
    apply: (s) => {
      applyVisibleDelta(s.stats, { management: 5, network: 6, bossApproval: 5, communication: 3, health: -2 });
      applyHiddenDelta(s.hidden, { faction: 8, ambition: 4 });
      return pickLine(s, [
        '散局时已经半夜十一点，但你至少摸清了高层下季度的真正算盘。',
        '代驾开过跨江大桥，你第一次觉得有些话确实只有在饭桌上才听得到。',
      ]);
    },
  },

  // ============ 管理线 M1–M5 专属 (5) ============
  {
    id: 'one_on_one',
    label: '请核心下属 1v1 喝咖啡',
    subtitle: '在离职单递上来之前，先听真话',
    badge: '管理',
    group: 'core',
    icon: 'coffee',
    energyCost: 1,
    moneyCost: 160,
    requiresEmployed: true,
    tags: ['management', 'loyalty'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'management',
    getWeight: () => 26,
    apply: (s) => {
      applyVisibleDelta(s.stats, { management: 6, peerRep: 6, communication: 3 });
      applyHiddenDelta(s.hidden, { subordinateLoyalty: 10, promiseCredibility: 5 });
      return pickLine(s, [
        '聊完半小时，你发现团队里最卡人的根本不是业务，是隔壁组乱改排期。',
        '他临走说了句“谢谢领导肯听我说完”，你恍惚想起多年前的自己。',
      ]);
    },
  },
  {
    id: 'cut_useless_meetings',
    label: '砍掉形式主义周会',
    subtitle: '把时间还给真正干活的人',
    badge: '管理',
    group: 'core',
    icon: 'clock',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['management', 'sanity'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'management',
    getWeight: () => 20,
    apply: (s) => {
      applyVisibleDelta(s.stats, { peerRep: 8, sanity: 5, management: 4, bossApproval: -2 });
      applyHiddenDelta(s.hidden, { subordinateLoyalty: 12, morality: 4 });
      return '把两小时“拉齐认知”改成了三行异步文字清单，全组在背后悄悄夸了你一周。';
    },
  },
  {
    id: 'cross_dept_alliance',
    label: '跨部门攒局换资源',
    subtitle: '提前把预算和接口人打通',
    badge: '管理',
    group: 'core',
    icon: 'briefcase',
    energyCost: 1,
    moneyCost: 380,
    requiresEmployed: true,
    tags: ['management', 'network'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'management' && getTierRank(s.tier) >= 4,
    getWeight: () => 24,
    apply: (s) => {
      applyVisibleDelta(s.stats, { management: 7, network: 7, bossApproval: 4 });
      s.kpi = Math.round(clamp(s.kpi + 6, 0, 100));
      return '一顿粤菜换来了下季度两个借调 HC，这笔买卖比写二十页 PPT 管用。';
    },
  },
  {
    id: 'talent_poach',
    label: '私下物色得力骨干',
    subtitle: '攒班底，才坐得稳位置',
    badge: '管理',
    group: 'core',
    icon: 'users',
    energyCost: 1,
    moneyCost: 220,
    requiresEmployed: true,
    tags: ['management', 'network'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'management' && getTierRank(s.tier) >= 5,
    getWeight: () => 22,
    apply: (s) => {
      applyVisibleDelta(s.stats, { management: 8, network: 6 });
      applyHiddenDelta(s.hidden, { deterrence: 6, ambition: 4 });
      return '跟一位老熟人聊透了半年规划，他说“你要真要开新盘子，随时算我一个”。';
    },
  },
  {
    id: 'board_narrative',
    label: '推演董事会战略盘',
    subtitle: '只看 ROI、人效和明年故事线',
    badge: '高管',
    group: 'core',
    icon: 'payslip',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['management', 'executive'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTierRank(s.tier) >= 6,
    getWeight: () => 28,
    apply: (s) => {
      applyVisibleDelta(s.stats, { management: 9, bossApproval: 7, sanity: -2 });
      s.kpi = Math.round(clamp(s.kpi + 7, 0, 100));
      return '关门推演了一晚上利润表和组织架构，你突然发现自己看员工也开始带小数点了。';
    },
  },

  // ============ 专家线 T3–T5 专属 (4) ============
  {
    id: 'pay_tech_debt',
    label: '闭关重构核心系统隐患',
    subtitle: '把最难啃的骨头焊成自己的护城河',
    badge: '专家',
    group: 'core',
    icon: 'code',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['competence', 'expert'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'expert',
    getWeight: () => 28,
    apply: (s) => {
      applyVisibleDelta(s.stats, { competence: 9, health: -2 });
      applyHiddenDelta(s.hidden, { replaceability: -8 });
      s.kpi = Math.round(clamp(s.kpi + 7, 0, 100));
      return '把核心延迟硬生生压降了六成，全公司没人再敢轻易提“替换掉老系统”。';
    },
  },
  {
    id: 'write_tech_column',
    label: '写技术专栏与开源文档',
    subtitle: '让行业里的人记住你的名字而非工号',
    badge: '专家',
    group: 'core',
    icon: 'book',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['competence', 'network'],
    isEligible: (s) => s.employed && !s.economy.startup.active && (getTrack(s.tier) === 'expert' || s.stats.competence >= 62),
    getWeight: (s) => (getTrack(s.tier) === 'expert' ? 24 : 10),
    apply: (s) => {
      applyVisibleDelta(s.stats, { competence: 6, network: 7, peerRep: 5 });
      return '文章一发出收到了二十几个业内私信，真正的安全感来自随时能走。';
    },
  },
  {
    id: 'arch_workshop',
    label: '带年轻人做架构复盘',
    subtitle: '少让他们踩你当年熬通宵踩过的坑',
    badge: '专家',
    group: 'core',
    icon: 'users',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['expert', 'peer'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'expert',
    getWeight: () => 20,
    apply: (s) => {
      applyVisibleDelta(s.stats, { peerRep: 8, communication: 5, competence: 4 });
      applyHiddenDelta(s.hidden, { subordinateLoyalty: 10, morality: 5 });
      return '白板画满了三面墙，散场时两个新人眼睛亮晶晶地把照片拍进了笔记本。';
    },
  },
  {
    id: 'industry_closed_salon',
    label: '出席首席技术闭门圆桌',
    subtitle: '跟同行交换真问题与下一代风向',
    badge: '专家',
    group: 'core',
    icon: 'radar',
    energyCost: 1,
    moneyCost: 200,
    requiresEmployed: true,
    tags: ['expert', 'network'],
    isEligible: (s) => s.employed && !s.economy.startup.active && getTrack(s.tier) === 'expert' && getTierRank(s.tier) >= 5,
    getWeight: () => 24,
    apply: (s) => {
      applyVisibleDelta(s.stats, { competence: 8, network: 9 });
      applyHiddenDelta(s.hidden, { replaceability: -6 });
      return '没有 PR 镜头也没有口号，一晚上聊透了三家大厂都没公开的踩雷实录。';
    },
  },

  // ============ 自主创业线 S 专属 (5) ============
  {
    id: 'pitch_vc_roadshow',
    label: '改 BP 约见投资人路演',
    subtitle: '找一笔能多续半年命的过桥资金',
    badge: '创业',
    group: 'core',
    icon: 'briefcase',
    energyCost: 1,
    moneyCost: 400,
    tags: ['startup', 'cash'],
    isEligible: (s) => s.economy.startup.active,
    getWeight: () => 26,
    apply: (s) => {
      const cashBoost = 60000 + Math.round(s.stats.network * 800);
      s.economy.startup.companyCash += cashBoost;
      applyVisibleDelta(s.stats, { network: 6, communication: 4, health: -2 });
      return `讲到喉咙冒烟，终于谈妥了一笔过桥/预付款意向，对公账户进账 ¥${cashBoost.toLocaleString()}。`;
    },
  },
  {
    id: 'founder_close_deal',
    label: '亲自跑客户签新订单',
    subtitle: '老板不做销售，账本很快见底',
    badge: '创业',
    group: 'core',
    icon: 'coin',
    energyCost: 1,
    moneyCost: 350,
    tags: ['startup', 'revenue'],
    isEligible: (s) => s.economy.startup.active,
    getWeight: () => 28,
    apply: (s) => {
      const revAdd = 15000 + Math.round(s.stats.communication * 180);
      s.economy.startup.monthlyRevenue += revAdd;
      applyVisibleDelta(s.stats, { communication: 5, health: -2 });
      return `在甲方楼下等了四十分钟终于签下合同，公司月营收涨了 ¥${revAdd.toLocaleString()}。`;
    },
  },
  {
    id: 'chase_client_payment',
    label: '蹲守甲方财务催回款',
    subtitle: '纸面营收不算钱，进账才算命',
    badge: '创业',
    group: 'core',
    icon: 'bank',
    energyCost: 1,
    moneyCost: 200,
    tags: ['startup', 'cash'],
    isEligible: (s) => s.economy.startup.active,
    getWeight: (s) => (s.economy.startup.companyCash < 450000 ? 30 : 18),
    apply: (s) => {
      const paid = 75000 + Math.round(s.stats.communication * 400);
      s.economy.startup.companyCash += paid;
      applyVisibleDelta(s.stats, { sanity: 4, communication: 3 });
      return `陪着财务小姐姐核对完最后一张验收单，¥${paid.toLocaleString()} 终于打进了对公户。`;
    },
  },
  {
    id: 'trim_company_burn',
    label: '核账砍掉虚胖烧钱项',
    subtitle: '停掉没产出的云主机和面子装修',
    badge: '创业',
    group: 'core',
    icon: 'payslip',
    energyCost: 1,
    moneyCost: 0,
    tags: ['startup', 'burn'],
    isEligible: (s) => s.economy.startup.active,
    getWeight: () => 22,
    apply: (s) => {
      const cut = Math.min(18000, Math.max(8000, Math.round(s.economy.startup.monthlyBurn * 0.14)));
      s.economy.startup.monthlyBurn = Math.max(25000, s.economy.startup.monthlyBurn - cut);
      applyVisibleDelta(s.stats, { management: 4, sanity: 3 });
      return `逐行删掉冗余订阅和服务费，每月少烧 ¥${cut.toLocaleString()}，你突然理解了当年抠门的老板。`;
    },
  },
  {
    id: 'late_bbq_team',
    label: '请创始团队吃烧烤稳军心',
    subtitle: '给发不出高薪的兄弟留点热气',
    badge: '创业',
    group: 'life',
    icon: 'heart',
    energyCost: 1,
    moneyCost: 600,
    tags: ['startup', 'loyalty'],
    isEligible: (s) => s.economy.startup.active,
    getWeight: () => 18,
    apply: (s) => {
      applyVisibleDelta(s.stats, { peerRep: 8, sanity: 6, happiness: 5 });
      applyHiddenDelta(s.hidden, { subordinateLoyalty: 14 });
      return '大排档烟火气里没人提融资对赌，只聊明天先把那个 bug 修好。';
    },
  },

  // ============ 跨阶段生活 / 婚育 / 房贷 / 危机 (9) ============
  {
    id: 'slack_recover',
    label: '关掉工作群睡到自然醒',
    subtitle: '吃碗热面发半天呆，世界不会塌',
    badge: '回血',
    group: 'life',
    icon: 'coffee',
    energyCost: 1,
    moneyCost: 120,
    tags: ['recover'],
    isEligible: () => true,
    getWeight: (s) => (s.stats.sanity < 65 ? 28 : 16),
    apply: (s) => {
      applyVisibleDelta(s.stats, { health: 6, sanity: 9, happiness: 7, bossApproval: -1 });
      return pickLine(s, [
        '手机扣在客厅沙发上整整一天，醒来阳光已经斜斜照到了窗台。',
        '煮了碗加蛋青菜面，把“收到”两个字暂时忘在了脑后。',
      ]);
    },
  },
  {
    id: 'fitness_checkup',
    label: '体检复查与夜跑健身',
    subtitle: '花钱买命，确认指标还没飘红',
    badge: '惜命',
    group: 'life',
    icon: 'pulse',
    energyCost: 1,
    moneyCost: 300,
    tags: ['health'],
    isEligible: () => true,
    getWeight: (s) => (s.stats.health < 68 || s.age >= 30 ? 28 : 16),
    apply: (s) => {
      applyVisibleDelta(s.stats, { health: 11, sanity: 4, happiness: 2 });
      return pickLine(s, [
        '报告上还有两个小箭头，医生说：“还好来得早，少喝两杯冰美式。”',
        '跑完五公里汗透后背，颈椎竟然没那么僵了。',
      ]);
    },
  },
  {
    id: 'night_river_walk',
    label: '夜里沿江暴走五公里',
    subtitle: '免费放空，把脑子里的会议声吹散',
    badge: '疏导',
    group: 'life',
    icon: 'rain',
    energyCost: 1,
    moneyCost: 0,
    tags: ['recover', 'sanity'],
    isEligible: (s) => s.stats.sanity < 82,
    getWeight: (s) => (s.stats.sanity < 62 ? 28 : 14),
    apply: (s) => {
      applyVisibleDelta(s.stats, { sanity: 11, health: 4, happiness: 4 });
      return '江风很凉，写字楼的灯在河面碎成一片。走了四十分钟，终于不那么堵心了。';
    },
  },
  {
    id: 'romance_date',
    label: '关掉手机认真吃顿热火锅',
    subtitle: '把周末留给还在身边的人',
    badge: '约会',
    group: 'life',
    icon: 'heart',
    energyCost: 1,
    moneyCost: 260,
    tags: ['family', 'romance'],
    isEligible: (s) => !s.economy.married,
    getWeight: () => 18,
    apply: (s) => {
      applyVisibleDelta(s.stats, { family: 8, happiness: 8, sanity: 5 });
      if (s.npcs.npc_partner) s.npcs.npc_partner.affinity = clamp(s.npcs.npc_partner.affinity + 6, 0, 100);
      return '两个人慢悠悠吃到九点，谁也没看一眼工作消息。';
    },
  },
  {
    id: 'spouse_cook_together',
    label: '准点回家买菜做饭',
    subtitle: '别让伴侣总对着冷掉的饭菜等你',
    badge: '婚姻',
    group: 'life',
    icon: 'heart',
    energyCost: 1,
    moneyCost: 180,
    tags: ['family', 'married'],
    isEligible: (s) => s.economy.married,
    getWeight: () => 24,
    apply: (s) => {
      applyVisibleDelta(s.stats, { family: 10, happiness: 8, sanity: 6 });
      if (s.npcs.npc_partner) s.npcs.npc_partner.affinity = clamp(s.npcs.npc_partner.affinity + 6, 0, 100);
      return '油烟机轰轰响，客厅终于有点“家”的样子而不是合租宿舍了。';
    },
  },
  {
    id: 'kid_weekend_park',
    label: '陪孩子去公园骑小车',
    subtitle: '他们长大的速度，比升职快多了',
    badge: '育儿',
    group: 'life',
    icon: 'heart',
    energyCost: 1,
    moneyCost: 240,
    tags: ['family', 'child'],
    isEligible: (s) => s.economy.hasChild,
    getWeight: () => 26,
    apply: (s) => {
      applyVisibleDelta(s.stats, { family: 12, happiness: 11, sanity: 5 });
      return '一下午追着跑满头大汗，比在会议室里汇报两小时舒坦一百倍。';
    },
  },
  {
    id: 'parents_care_call',
    label: '给爸妈打长电话寄体检卡',
    subtitle: '他们报喜不报忧，总得主动问一句',
    badge: '父母',
    group: 'life',
    icon: 'phone',
    energyCost: 1,
    moneyCost: 360,
    tags: ['family', 'parents'],
    isEligible: (s) => s.age >= 28 || s.economy.parentsNeedCare,
    getWeight: (s) => (s.economy.parentsNeedCare ? 24 : 14),
    apply: (s) => {
      applyVisibleDelta(s.stats, { family: 10, happiness: 5, sanity: 4 });
      if (s.npcs.npc_mom) s.npcs.npc_mom.affinity = clamp(s.npcs.npc_mom.affinity + 5, 0, 100);
      if (s.npcs.npc_dad) s.npcs.npc_dad.affinity = clamp(s.npcs.npc_dad.affinity + 5, 0, 100);
      return '妈妈嘴上嫌乱花钱，挂电话前却念叨了三遍“冬天早点回家”。';
    },
  },
  {
    id: 'prepay_mortgage_chunk',
    label: '提前还 3 万房贷本金',
    subtitle: '月供少一截，底气厚一寸',
    badge: '还贷',
    group: 'flex',
    icon: 'bank',
    energyCost: 1,
    moneyCost: 0,
    tags: ['finance', 'mortgage'],
    isEligible: (s) => s.economy.mortgageBalance >= 50000 && s.economy.cash >= 60000,
    getWeight: () => 22,
    apply: (s) => {
      const pay = 30000;
      s.economy.cash -= pay;
      s.economy.mortgageBalance = Math.max(0, s.economy.mortgageBalance - pay);
      if (s.economy.mortgageBalance <= 0) {
        s.economy.mortgageMonthly = 0;
        s.economy.mortgageMonthsLeft = 0;
      } else {
        s.economy.mortgageMonthly = calculateMortgagePayment(
          s.economy.mortgageBalance,
          0.036,
          Math.max(12, s.economy.mortgageMonthsLeft),
        );
      }
      applyVisibleDelta(s.stats, { sanity: 9, happiness: 8 });
      return `扣款短信弹出 ¥30,000，重新计算的月供降至 ¥${s.economy.mortgageMonthly.toLocaleString()}，呼吸突然顺畅了不少。`;
    },
  },
  {
    id: 'study_labor_arbitration',
    label: '研读劳动法整理仲裁卷宗',
    subtitle: '不主动惹事，但手里必须有牌',
    badge: '防身',
    group: 'flex',
    icon: 'folder',
    energyCost: 1,
    moneyCost: 0,
    requiresEmployed: true,
    tags: ['evidence', 'arbitration'],
    isEligible: (s) =>
      s.employed &&
      !s.economy.startup.active &&
      (s.companyStatus === 'cost_cutting' || s.companyStatus === 'crisis' || s.hidden.scapegoatRisk >= 42 || s.age >= 33),
    getWeight: () => 26,
    apply: (s) => {
      const evId = `ev_law_${s.turn}_${s.evidence.length}`;
      s.evidence.push(
        createEvidenceFromDraft(
          s,
          {
            id: evId,
            kind: 'raw_draft',
            title: `${s.year}.${s.month} 考勤/工资流水与仲裁准备包`,
            summary: '完整导出了银行流水、社保基数核对单与劳动合同扫描件。',
            power: 22,
            tags: ['pip', 'transfer', 'arbitration'],
          },
          'action_study_labor_law',
        ),
      );
      s.counters.evidenceCollected += 1;
      applyHiddenDelta(s.hidden, { deterrence: 10, scapegoatRisk: -8 });
      applyVisibleDelta(s.stats, { sanity: 5 });
      return '核对完劳动合同和打卡记录后，即使风声再紧，你心里也稳得像块压舱石。';
    },
  },
];

export const ACTION_SPEC_MAP = new Map<FreeTimeActionId, ContextualActionSpec>(
  ACTION_SPECS.map((a) => [a.id, a]),
);

function weightedTakeUnique(
  state: GameState,
  candidates: readonly ContextualActionSpec[],
  count: number,
  pickedSet: Set<FreeTimeActionId>,
  avoidSet: Set<FreeTimeActionId>,
): FreeTimeActionId[] {
  const result: FreeTimeActionId[] = [];
  for (let i = 0; i < count; i++) {
    const avail = candidates.filter((c) => !pickedSet.has(c.id));
    if (avail.length === 0) break;
    const step = weightedPick(state.rngState, avail, (c) => {
      let w = Math.max(1, c.getWeight(state));
      if (avoidSet.has(c.id)) w *= 0.2;
      return w;
    });
    state.rngState = step.state;
    pickedSet.add(step.value.id);
    result.push(step.value.id);
  }
  return result;
}

/**
 * 为当前回合动态发牌 6 张情境行动卡：
 * 保底 2 张身份核心卡 + 2 张身心/生活卡 + 2 张轮换机动卡（不足则从其余合格卡补齐）。
 * 优先对上一回合刚选过的卡与传入的 avoidIds 降权，确保每回合安排新鲜且契合当下处境。
 */
export function dealTurnActions(
  state: GameState,
  avoidIds: readonly FreeTimeActionId[] = [],
  count = 6,
): FreeTimeActionId[] {
  const eligible = ACTION_SPECS.filter((a) => a.isEligible(state));
  const pickedSet = new Set<FreeTimeActionId>();
  const avoidSet = new Set<FreeTimeActionId>([...state.lastTurnActions, ...avoidIds]);

  const corePool = eligible.filter((a) => a.group === 'core');
  const lifePool = eligible.filter((a) => a.group === 'life');
  const flexPool = eligible.filter((a) => a.group === 'flex');

  const hand: FreeTimeActionId[] = [
    ...weightedTakeUnique(state, corePool, 2, pickedSet, avoidSet),
    ...weightedTakeUnique(state, lifePool, 2, pickedSet, avoidSet),
    ...weightedTakeUnique(state, flexPool, 2, pickedSet, avoidSet),
  ];

  if (hand.length < count) {
    hand.push(...weightedTakeUnique(state, eligible, count - hand.length, pickedSet, avoidSet));
  }

  return hand;
}
