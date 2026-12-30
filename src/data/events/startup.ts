import type { StoryEvent } from '../../core/types';

export const STARTUP_EVENTS: readonly StoryEvent[] = [
  {
    id: 'ev_st_01_equity_split',
    title: '第一页白纸上的股权分配',
    category: 'startup',
    scene: 'startup_office',
    mood: 'night',
    timeTag: '创业第 1 月',
    speakerNpcId: 'npc_zhengkai',
    speakerExpression: 'neutral',
    milestone: true,
    once: true,
    condition: { startupActive: true },
    body: '外卖盒子铺了一桌，郑凯拿出合同草稿：“咱俩怎么分？五五开显得够哥们，还是你 60 我 40？”',
    choices: [
      {
        id: 'c1',
        text: '写清 60/40 加上四年成熟机制与退出条款，先小人后君子。',
        resultText: '郑凯皱了皱眉但还是签了：“好，真做到后面这确实能救公司。”',
        effects: { stats: { management: 8, sanity: 4 }, startupDelta: { equityDelta: 4 } },
      },
      {
        id: 'c2',
        text: '五五开各拿一半，图个彼此心安。',
        resultText: '气氛很好，但你隐隐担心未来决策僵持时谁拍板。',
        effects: { stats: { peerRep: 6, happiness: 4 }, startupDelta: { equityDelta: -10 } },
      },
      {
        id: 'c3',
        text: '预留 15% 期权池给后续核心员工，两人同比例稀释。',
        resultText: '你们还没融到资，就已经开始为未来留人铺路了。',
        effects: { stats: { management: 6, network: 6 }, startupDelta: { equityDelta: -5, teamDelta: 1 } },
      },
    ],
  },
  {
    id: 'ev_st_02_vc_veto',
    title: '天使轮的回购对赌条款',
    category: 'startup',
    scene: 'boardroom',
    mood: 'dusk',
    timeTag: '融资关键节点',
    speakerNpcId: 'npc_vc_wu',
    speakerExpression: 'smug',
    milestone: true,
    once: true,
    condition: { startupActive: true },
    body: 'VC 吴骏把钢笔推过来：“估值给你做到三千万，钱下周打。唯一条件是加一条：三年没做到上市或营收翻五倍，按年化 8% 个人连带回购。”',
    choices: [
      {
        id: 'c1',
        text: '咬牙接受，先拿到 300 万现金流活下去再说。',
        resultText: '钱到账那刻全员欢呼，只有你在厕所里盯着那行小字发了半天呆。',
        effects: {
          startupDelta: { cashDelta: 3_000_000, stage: 'series_a', equityDelta: -15, vetoClause: true },
          setFlags: ['flag_startup_funded', 'flag_startup_veto'],
          stats: { sanity: -8, management: 6 },
        },
      },
      {
        id: 'c2',
        text: '硬气删掉个人连带回购，哪怕估值砍掉三成只拿 180 万。',
        resultText: '吴骏笑你“太谨慎”，但你守住了家底不被一夜清算的红线。',
        effects: {
          startupDelta: { cashDelta: 1_800_000, stage: 'series_a', equityDelta: -12, vetoClause: false },
          setFlags: ['flag_startup_funded'],
          stats: { sanity: 6, competence: 6 },
        },
      },
      {
        id: 'c3',
        text: '彻底拒签这轮风投，转头去死磕甲方现金流走盈利路线。',
        resultText: '走得慢得像乌龟，但账上的每一分钱终于都姓你自己的姓。',
        effects: {
          startupDelta: { revenueDelta: 45000, stage: 'profitable' },
          stats: { competence: 8, health: -4 },
        },
      },
    ],
  },
  {
    id: 'ev_st_03_exit_choice',
    title: '桌上的收购意向书与上市梦',
    category: 'startup',
    scene: 'boardroom',
    mood: 'night',
    timeTag: '创业第 3 年 · 命运分叉',
    speakerNpcId: 'npc_vc_wu',
    speakerExpression: 'smile',
    milestone: true,
    once: true,
    condition: { startupActive: true, minAge: 28, minStartupMonths: 12 },
    body: '巨头递来了 1,500 万现金收购协议，足够你彻底还清房贷十年无忧；但吴骏在旁边激动地说：“再撑十八个月，咱们冲创业板上市！”',
    choices: [
      {
        id: 'c1',
        text: '签字卖掉公司，落袋为安把自由买回来。',
        resultText: '转账短信响起那一刻，你终于不用在发薪日前一夜睁眼到天亮了。',
        effects: { startupDelta: { stage: 'acquired' }, stats: { happiness: 14, sanity: 14 }, soundCue: 'coin' },
      },
      {
        id: 'c2',
        text: '拒绝收购，押上全部积累冲刺敲钟上市！',
        resultText: '命运没有辜负那三年贴满白板的深夜。敲钟的铜声震得手心发麻。',
        effects: { startupDelta: { stage: 'ipo' }, setFlags: ['flag_rejected_buyout'], stats: { network: 14, happiness: 10 }, soundCue: 'stamp' },
      },
      {
        id: 'c3',
        text: '不卖也不强冲 IPO，稳稳当个小而美的盈利掌柜。',
        resultText: '十几个人的团队，准时发薪，准点关灯，现金流稳得像座小山。',
        effects: { startupDelta: { stage: 'profitable', revenueDelta: 80000 }, stats: { health: 8, sanity: 10, happiness: 10 } },
      },
    ],
  },
  ...buildExtraStartupEvents(),
];

function buildExtraStartupEvents(): StoryEvent[] {
  const items: [string, string, string, string][] = [
    ['ev_st_04_two_months_cash', '账上只剩两个月工资', 'npc_zhengkai', '财务把对公余额截图发进小群：只剩 19 万。下个月就是五险一金和房租大关。'],
    ['ev_st_05_client_delay', '甲方尾款卡在“流程中”', 'npc_tang_client', '四十万验收款已经拖了四个月，唐总客气地说：“财务年底关账了，明年开春再看。”'],
    ['ev_st_06_core_poached', '大厂挖角你的首席程序员', 'npc_amy_hh', '瀚海开出你两倍的现金工资挖你的核心骨干，年轻人眼里闪烁着动摇。'],
    ['ev_st_07_pivot_night', '上线三个月，日活只有 87', 'npc_zhengkai', '你们熬了一整年的心血没人买单。白板上画满的增长曲线看起来像一个冷笑话。'],
    ['ev_st_08_first_hire', '面试第一个员工时的自己', 'npc_he_xiaochuan', '年轻的应聘者问你：“公司未来有期权和年终奖吗？平时加班多吗？”'],
    ['ev_st_09_tax_audit', '第一次遇到税务和社保核查', 'npc_lisa_hr', '以前总骂公司抠门，今天自己看到社保基数账单时才第一次倒吸一口凉气。'],
    ['ev_st_10_cofounder_fight', '跟合伙人半夜在楼道吵红了眼', 'npc_zhengkai', '一个想烧钱买量抢市场，一个想收缩团队活下去。'],
    ['ev_st_11_big_order', '一笔救命的百万定制大单', 'npc_tang_client', '客户愿意预付五十万，但要求把原本两个月的功能硬压到二十天。'],
    ['ev_st_12_pr_attack', '竞对突然发稿黑你抄袭', 'npc_vc_wu', '一篇十万加的公众号文章直接点名你们，几个在谈客户立刻暂停了付款。'],
    ['ev_st_13_office_move', '从居民楼搬去孵化器', 'npc_zhengkai', '虽然租金多了一倍，但至少见客户时不用再穿过晾着床单的阳台了。'],
    ['ev_st_14_salary_cut_self', '停发自己三个月工资', 'npc_partner', '伴侣看着空荡荡的工资卡短信没骂你，只是默默把自己的储蓄卡放在了餐桌上。'],
    ['ev_st_15_server_bill', '云账单突然爆了八万', 'npc_deng_qa', '一次配置错误加上刷量攻击，一夜之间烧掉了团队半个月的饭钱。'],
    ['ev_st_16_angel_refuse', '连续见了 23 位投资人全被拒', 'npc_vc_wu', '第 23 位连你的 BP 第三页都没翻完，就笑着问“巨头做了你们怎么办”。'],
    ['ev_st_17_first_profit', '第一个实现正现金流的月份', 'npc_zhengkai', '账上终于多出了 12 万净盈余，两个人蹲在公司门口分了一碗牛肉面。'],
    ['ev_st_18_key_bug_launch', '发布会前夜演示 Demo 崩了', 'npc_zhengkai', '明天早上十点就要登台演示，数据库却突然报错。'],
    ['ev_st_19_family_pressure', '爸妈偷偷打听“还在打工吗”', 'npc_mom', '亲戚聚会上所有人都在晒铁饭碗，妈妈替你圆场说“在外面做大项目”。'],
    ['ev_st_20_burn_vs_grow', '烧钱扩张还是稳步盈利', 'npc_vc_wu', '投资人催你立刻把团队从 12 人扩到 40 人抢赛道故事。'],
  ];

  return items.map(([id, title, speaker, body], idx) => ({
    id,
    title,
    category: 'startup',
    scene: 'startup_office',
    mood: idx % 2 === 0 ? 'night' : 'dusk',
    timeTag: '创业实战节点',
    speakerNpcId: speaker,
    speakerExpression: idx % 3 === 0 ? 'anxious' : idx % 3 === 1 ? 'neutral' : 'exhausted',
    body,
    condition: { startupActive: true },
    choices: [
      {
        id: 'c1',
        text: '咬牙开源节流、自己亲自上阵啃最难的那块骨头。',
        resultText: '头发又少了一点，但对公账户终于往安全线挪回了一步。',
        effects: { startupDelta: { cashDelta: 120000, revenueDelta: 12000 }, stats: { health: -4, competence: 5 } },
      },
      {
        id: 'c2',
        text: '拿透明账本跟团队/客户摊牌谈判，守住长期信任。',
        resultText: '虽然短痛难熬，但真留下来的都是能一起打硬仗的人。',
        effects: { startupDelta: { revenueDelta: 18000 }, stats: { management: 6, communication: 5 }, hidden: { subordinateLoyalty: 10 } },
      },
      {
        id: 'c3',
        text: '狠下心砍掉低效投入，把燃烧率强行压下来三成。',
        resultText: '团队气氛冷了两天，但活下去的跑道多出了整整半年。',
        effects: { startupDelta: { burnDelta: -18000, cashDelta: 80000 }, stats: { sanity: 3, peerRep: -3 } },
      },
    ],
  }));
}
