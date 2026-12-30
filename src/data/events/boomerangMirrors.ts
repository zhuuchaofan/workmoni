import type { StoryEvent } from '../../core/types';
import { BOOMERANG_PAIRS } from '../boomerangs';

/**
 * 24 组完整成对的回旋镖镜像事件（上位者 / 前辈视角）。
 * 严禁在选项与反馈中添加任何道德说教或数值提示，由 UI 触发灰度胶片闪回与降调钢琴音。
 */
export const BOOMERANG_MIRROR_EVENTS: readonly StoryEvent[] = BOOMERANG_PAIRS.map((pair, idx) => {
  const scenes: StoryEvent['scene'][] = [
    'open_office', 'boardroom', 'manager_office', 'interview_room', 'late_office', 'open_office',
    'manager_office', 'manager_office', 'boardroom', 'boardroom', 'boardroom', 'manager_office',
    'manager_office', 'open_office', 'manager_office', 'open_office', 'interview_room', 'interview_room',
    'boardroom', 'boardroom', 'family_living', 'manager_office', 'boardroom', 'startup_office',
  ];
  const speakers: StoryEvent['speakerNpcId'][] = [
    'npc_he_xiaochuan', 'npc_he_xiaochuan', 'npc_he_xiaochuan', 'npc_lisa_hr', 'npc_he_xiaochuan', 'npc_lisa_hr',
    'npc_he_xiaochuan', 'npc_lisa_hr', 'npc_he_xiaochuan', 'npc_he_xiaochuan', 'npc_fang_board', 'npc_he_xiaochuan',
    'npc_he_xiaochuan', 'npc_he_xiaochuan', 'npc_lisa_hr', 'npc_he_xiaochuan', 'npc_lisa_hr', 'npc_lisa_hr',
    'npc_he_xiaochuan', 'npc_xuming', 'npc_he_xiaochuan', 'npc_zhengkai', 'npc_ma_sales', 'npc_zhengkai',
  ];

  return {
    id: pair.mirrorEventId,
    title: `似曾相识：${pair.title}`,
    category: 'boomerang_mirror',
    scene: scenes[idx] ?? 'manager_office',
    mood: idx % 2 === 0 ? 'dusk' : 'night',
    timeTag: '时光回声 · 角色反转',
    speakerNpcId: speakers[idx] ?? 'npc_he_xiaochuan',
    speakerExpression: 'anxious',
    boomerangMirrorOf: pair.id,
    once: true,
    weight: 40,
    condition: {
      minAge: idx === 23 ? 27 : 28,
      requiresBoomerangSeed: pair.id,
      excludedBoomerangResolved: pair.id,
    },
    body: `轮到你坐在桌子这一边了。对面的人正小心翼翼地看着你，空气里飘着熟悉得令人发怔的沉默——${pair.theme}又一次摆在了你的眼前。`,
    choices: [
      {
        id: 'repeat',
        text: pair.mirrorSummaryRepeat.length > 36 ? pair.mirrorSummaryRepeat.slice(0, 36) + '…' : pair.mirrorSummaryRepeat,
        resultText: pair.mirrorSummaryRepeat,
        effects: {
          stats: { bossApproval: 5, management: 3, sanity: -4 },
          hidden: { morality: -8, exploitation: 6 },
          resolveBoomerangMirror: {
            pairId: pair.id,
            role: 'repeat',
            currentQuote: pair.mirrorSummaryRepeat,
          },
          soundCue: 'boomerang',
        },
      },
      {
        id: 'break',
        text: pair.mirrorSummaryBreak.length > 36 ? pair.mirrorSummaryBreak.slice(0, 36) + '…' : pair.mirrorSummaryBreak,
        resultText: pair.mirrorSummaryBreak,
        effects: {
          stats: { peerRep: 8, happiness: 5, bossApproval: -3 },
          hidden: { morality: 10, subordinateLoyalty: 12, promiseCredibility: 8 },
          resolveBoomerangMirror: {
            pairId: pair.id,
            role: 'break',
            currentQuote: pair.mirrorSummaryBreak,
          },
          soundCue: 'warning',
        },
      },
      {
        id: 'defer',
        text: '先停下来深吸一口气，把决定推迟到明天早上再说。',
        resultText: '这一晚你没有立刻说出那句顺口的话。',
        effects: {
          stats: { sanity: 4, communication: 3 },
          hidden: { morality: 4 },
          resolveBoomerangMirror: {
            pairId: pair.id,
            role: 'break',
            currentQuote: '“今晚大家都先回去，这件事明天九点半我来亲自处理。”',
          },
          soundCue: 'warning',
        },
      },
    ],
  };
});
