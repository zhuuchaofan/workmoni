import type { StoryEvent } from '../../core/types';

export const EXECUTIVE_EVENTS: readonly StoryEvent[] = [
  {
    id: 'ev_exec_01_board_efficiency',
    title: '董事会的 15% 裁员指标',
    category: 'executive',
    scene: 'boardroom',
    mood: 'night',
    timeTag: '董事闭门会 · 晚 21:00',
    speakerNpcId: 'npc_fang_board',
    speakerExpression: 'neutral',
    milestone: true,
    once: true,
    condition: { minRank: 6 },
    body: '方正德摘下眼镜擦了擦：“我不要听情怀故事。下季度净利润率必须提升四个点，下个月全公司裁员比例能不能提到 15%？”',
    choices: [
      {
        id: 'c1',
        text: '“不砍核心研发，我靠砍高管招待费、低效广告和外包凑出这四个点。”',
        resultText: '董事会沉默了整整十秒。方正德第一次露出了一点意外：“给你一个季度。”',
        effects: {
          stats: { management: 10, peerRep: 12, bossApproval: 6, sanity: -4 },
          hidden: { morality: 12, subordinateLoyalty: 16, deterrence: 10 },
          timelineNote: '在董事会顶住压力，用砍非核心开支保住基层团队。',
        },
      },
      {
        id: 'c2',
        text: '照单签下 15% 名单，但要求法务确保每一位都足额发放法定 N+1。',
        resultText: '你没有当圣人，但也守住了商业底线里最基本的体面。',
        effects: {
          stats: { bossApproval: 10, sanity: -6, peerRep: -4 },
          hidden: { promiseCredibility: 6, morality: -2 },
          setFlags: ['flag_first_layoff_signed'],
        },
      },
      {
        id: 'c3',
        text: '为了财报数字更漂亮，默许 HR 用“调岗/PIP”压低一半赔偿成本。',
        resultText: '季度利润率如期飘红，股价涨了 4%。只是大楼里的氛围彻底冷得像冰窖。',
        effects: {
          stats: { bossApproval: 14, peerRep: -14, happiness: -6 },
          hidden: { morality: -20, subordinateLoyalty: -20, scapegoatRisk: 10 },
          betrayPerson: true,
        },
      },
    ],
  },
  {
    id: 'ev_exec_02_ceo_shortlist',
    title: '通往顶层的最后一张门票',
    category: 'executive',
    scene: 'boardroom',
    mood: 'night',
    timeTag: '高层换届前夜',
    speakerNpcId: 'npc_fang_board',
    speakerExpression: 'smug',
    milestone: true,
    once: true,
    condition: { minRank: 7 },
    body: '老 CEO 即将退居幕后。方正德把你留在最后：“董事会把你放进了最终候选两人名单。告诉我，你当 CEO 第一天会先动谁？”',
    choices: [
      {
        id: 'c1',
        text: '“先动虚胖的汇报层级，把预算重新还给离客户最近的人。”',
        resultText: '答案冷静锋利，董事会对你投下了关键一票。',
        effects: {
          promotionAttempt: 'management',
          stats: { management: 10, communication: 8, bossApproval: 8 },
          setFlags: ['flag_ceo_shortlist'],
          soundCue: 'stamp',
        },
      },
      {
        id: 'c2',
        text: '“我会公开全部高管业绩账本，不搞密室清洗。”',
        resultText: '有人皱眉有人鼓掌，但你守住了自己的格局。',
        effects: {
          promotionAttempt: 'management',
          stats: { peerRep: 10, management: 6 },
          hidden: { morality: 10, bossSuspicion: 8 },
          setFlags: ['flag_ceo_shortlist'],
        },
      },
      {
        id: 'c3',
        text: '“其实我更适合做首席科学家/架构顾问，总裁椅留给更合适的人。”',
        resultText: '方正德愣了一下，随即郑重点头：“能抵挡权力诱惑的人更少见。”',
        effects: {
          promotionAttempt: 'expert',
          stats: { competence: 10, sanity: 10, happiness: 8 },
        },
      },
    ],
  },
  ...buildExtraExecEvents(),
];

function buildExtraExecEvents(): StoryEvent[] {
  const titles = [
    '高层派系清洗前夕', '上市财报的“美化”诱惑', '并购案里的核心员工安置', '公关危机谁来当发言人',
    '高管期权回购折价谈判', '子公司亏损关停拍板', '董事长儿子的空降简历', '竞对高管挖角整支团队',
    '核心专利授权还是自用', '媒体曝光加班文化的声明', '股东会对赌倒计时 90 天', '老战友挪用公款的举报信',
    '跨国业务被制裁应急预案', '企业文化墙重新换口号', '总裁办的匿名投诉箱', '年终分红 vs 研发投入',
    '接班人梯队的隐秘猜忌', '数据泄漏后的凌晨道歉信', '行业峰会的巅峰圆桌', '审计师在会议室翻旧账',
    '副总裁退位前最后一次敬酒', '大客户要求独享排他条款', '员工集体申请恢复年终奖', '辞去高管还是再战三年',
  ];
  const bodies = [
    '有人递给你一份竞争对手副总的黑料邮件，只要转发给审计组，对方下周就会出局。',
    '财务总监低声说：“只要把下季度签的合同提前确认收入，今年财报就能扭亏为盈。”',
    '刚刚收购了一家 60 人的小团队，他们创始人眼里满是对未来的不安。',
    '产品出了重大负面舆论，公关部问你要不要发一封满是“我们深表歉意”但绝不提赔偿的声明。',
    '公司想用五折回购你手里快到期的期权，理由是“资本市场整体估值回调”。',
    '华南子公司连亏两年，但那里的负责人是你十年前患难与共的旧相识。',
    'HR 偷偷把一份背景平平却盖着“董事长直推”印章的副总裁助理简历放在你桌上。',
    '隔壁巨头开出双倍现金想把你一手带出来的七人核心小组整体打包挖走。',
    '外企愿意出三千万买断核心专利使用权，代价是未来五年你的行业影响力会被封死。',
    '一篇《我在大厂干到凌晨两点》的帖子刷屏了，公关部连夜写好稿子等你签字盖章。',
    '业绩对赌还差 18%，如果完不成，今年所有高管奖金归零并触发估值调整。',
    '内审转交给你一封实名举报信——当年提拔过你的老领导似乎在供应商回扣里伸了手。',
    '海外合作方突然中止关键云服务接口，必须在 48 小时内拿出国产替代切换路线。',
    '品牌部花两百万设计了新的核心价值观，问你要不要把“狼性”改写成“长期主义”。',
    '匿名信箱收到十二封投诉，矛头直指你一手提拔的某个最能出业绩但爱骂人的总监。',
    '账面躺着一笔意外利润：发给员工当奖金，还是砸进三年后才见效的底层研发？',
    '你培养的得力副手开始在董事面前频繁独立露面，你突然明白了当年老上司的戒备心。',
    '系统出现少量字段泄露，内部有人建议“悄悄补丁修好别对外发公告”。',
    '主持人笑着问台下的年轻人：“您给刚入行的毕业生一条最重要的忠告是什么？”',
    '四大会计师在你的旧审批单里发现了一张两年前签得过于草率的补充协议。',
    '曾经呼风唤雨的周 VP 办完了退休手续，临走约你喝茶，只点了一壶最便宜的普洱。',
    '占营收 30% 的大客户逼你签排他协议，签了今年稳赢，不签明天可能丢单。',
    '群情激奋的代表递上请愿书，希望至少恢复去年砍掉的半个月绩效奖金。',
    '医生、伴侣和董事会都在等你一个决定：继续坐在这张滚烫的椅子上，还是体面转身。',
  ];

  return titles.map((title, idx) => ({
    id: `ev_exec_${String(idx + 3).padStart(2, '0')}_node`,
    title,
    category: 'executive',
    scene: idx % 3 === 0 ? 'boardroom' : idx % 3 === 1 ? 'manager_office' : 'late_office',
    mood: idx % 2 === 0 ? 'projection' : 'night',
    timeTag: '高层关键决策',
    speakerNpcId: idx % 4 === 0 ? 'npc_fang_board' : idx % 4 === 1 ? 'npc_zhou_vp' : idx % 4 === 2 ? 'npc_ma_sales' : 'npc_lisa_hr',
    speakerExpression: idx % 3 === 0 ? 'neutral' : idx % 3 === 1 ? 'anxious' : 'smug',
    body: bodies[idx],
    once: idx < 10,
    condition: { minRank: 6 },
    choices: [
      {
        id: 'c1',
        text: '坚持长期合规与透明度原则，哪怕短期报表难看。',
        resultText: '会议室里有人叹气，但也有几双眼睛重新亮了起来。',
        effects: {
          stats: { peerRep: 8, sanity: 5, competence: 4 },
          hidden: { morality: 10, deterrence: 8, subordinateLoyalty: 10 },
          setFlags: idx === 11 ? ['flag_exposed_corruption'] : undefined,
        },
      },
      {
        id: 'c2',
        text: '从全局利润与股东回报出发，做一次冷静残酷的商业取舍。',
        resultText: '股价和利润率都笑了。只是晚上关灯后，窗外玻璃里的你看起来有点陌生。',
        effects: {
          stats: { bossApproval: 10, management: 6, happiness: -4 },
          hidden: { morality: -8, ambition: 8 },
          cashDelta: idx === 4 ? 120000 : 25000,
        },
      },
      {
        id: 'c3',
        text: '折中谈判：设定过渡期与补偿机制，给双方都留一点退路。',
        resultText: '没有拍手称快，也没有彻底炸雷，这正是成年世界最常见的解法。',
        effects: {
          stats: { communication: 8, network: 6, management: 5 },
          hidden: { promiseCredibility: 6 },
        },
      },
    ],
  }));
}
