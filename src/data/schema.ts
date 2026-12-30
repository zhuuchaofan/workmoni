import { z } from 'zod';
import { REGISTERED_FLAG_SET } from './flags';
import { COMPANIES } from './companies';
import { NPCS } from './npcs';
import { BOOMERANG_PAIRS } from './boomerangs';
import { ALL_EVENTS } from './events';
import { ACHIEVEMENTS, ENDINGS } from './endings';
import type { GameDataset } from '../core/engine';

const SceneIdSchema = z.enum([
  'dorm', 'rental_room', 'interview_room', 'subway', 'open_office', 'pantry',
  'late_office', 'manager_office', 'boardroom', 'hospital_ward', 'family_living',
  'startup_office', 'arbitration_hall',
]);

const MoodSchema = z.enum(['morning', 'noon', 'dusk', 'night', 'rain_night', 'hospital', 'projection']);
const ExprSchema = z.enum(['neutral', 'smile', 'angry', 'anxious', 'exhausted', 'smug', 'shocked']);
const TierSchema = z.enum(['P0', 'P1', 'P2', 'P3', 'M1', 'M2', 'M3', 'M4', 'M5', 'T3', 'T4', 'T5', 'S']);
const TrackSchema = z.enum(['ic', 'management', 'expert', 'startup']);
const DisputeTagSchema = z.enum(['blame', 'pip', 'transfer', 'arbitration']);

const ConditionSchema = z.object({
  minAge: z.number().optional(),
  maxAge: z.number().optional(),
  minRank: z.number().optional(),
  maxRank: z.number().optional(),
  employed: z.boolean().optional(),
  tracks: z.array(TrackSchema).optional(),
  tiers: z.array(TierSchema).optional(),
  requiredFlags: z.array(z.string()).optional(),
  excludedFlags: z.array(z.string()).optional(),
  macroCycles: z.array(z.enum(['boom', 'stable', 'winter'])).optional(),
  companyStatuses: z.array(z.enum(['hypergrowth', 'healthy', 'stagnant', 'cost_cutting', 'crisis'])).optional(),
  minCash: z.number().optional(),
  maxCash: z.number().optional(),
  hasMortgage: z.boolean().optional(),
  married: z.boolean().optional(),
  hasChild: z.boolean().optional(),
  startupActive: z.boolean().optional(),
  minStats: z.record(z.number()).optional(),
  maxStats: z.record(z.number()).optional(),
  minHidden: z.record(z.number()).optional(),
  maxHidden: z.record(z.number()).optional(),
  requiredEvidenceTag: DisputeTagSchema.optional(),
  requiresBoomerangSeed: z.string().optional(),
  excludedBoomerangResolved: z.string().optional(),
  minCompanyMonths: z.number().optional(),
  maxCompanyMonths: z.number().optional(),
  minStartupMonths: z.number().optional(),
  actionBias: z.array(z.string()).optional(),
  npcIdPresent: z.string().optional(),
  minNpcAffinity: z.number().optional(),
  maxNpcAffinity: z.number().optional(),
}).strict();

const EffectSchema = z.object({
  stats: z.record(z.number()).optional(),
  hidden: z.record(z.number()).optional(),
  cashDelta: z.number().optional(),
  salaryPctDelta: z.number().optional(),
  overtimeHours: z.number().optional(),
  setFlags: z.array(z.string()).optional(),
  clearFlags: z.array(z.string()).optional(),
  addEvidence: z.object({
    id: z.string().min(1),
    kind: z.enum(['email_cc', 'chat_screenshot', 'audio_memo', 'raw_draft']),
    title: z.string().min(1),
    summary: z.string().min(1),
    power: z.number().positive(),
    tags: z.array(DisputeTagSchema).min(1),
  }).optional(),
  npcMemory: z.object({
    npcId: z.string().min(1),
    sentiment: z.enum(['helped', 'harmed', 'blamed', 'favored', 'neutral']),
    affinityDelta: z.number(),
    summary: z.string().min(1),
  }).optional(),
  scheduleEvents: z.array(z.object({
    eventId: z.string().min(1),
    delayTurns: z.number().int().min(1),
    priority: z.number().optional(),
  })).optional(),
  recordBoomerangSeed: z.object({
    pairId: z.string().min(1),
    aggressorNpcId: z.string().optional(),
    aggressorNameOverride: z.string().optional(),
    aggressorRoleOverride: z.string().optional(),
    quote: z.string().min(1),
    feeling: z.string().min(1),
  }).optional(),
  resolveBoomerangMirror: z.object({
    pairId: z.string().min(1),
    role: z.enum(['repeat', 'break']),
    currentQuote: z.string().min(1),
  }).optional(),
  promotionAttempt: z.enum(['management', 'expert', 'auto', 'none']).optional(),
  startJobOfferCompanyId: z.string().optional(),
  triggerLayoff: z.object({
    forcedMode: z.enum(['N+1', '2N', 'none', 'dispute']).optional(),
  }).optional(),
  triggerArbitration: z.boolean().optional(),
  startStartup: z.object({
    companyName: z.string().optional(),
    seedCapital: z.number().optional(),
  }).optional(),
  startupDelta: z.object({
    cashDelta: z.number().optional(),
    revenueDelta: z.number().optional(),
    burnDelta: z.number().optional(),
    teamDelta: z.number().optional(),
    equityDelta: z.number().optional(),
    stage: z.enum(['seed', 'series_a', 'profitable', 'ipo', 'bankrupt', 'acquired']).optional(),
    vetoClause: z.boolean().optional(),
  }).optional(),
  buyHouse: z.object({ price: z.number().positive(), downPaymentPct: z.number().positive().max(1) }).optional(),
  marry: z.boolean().optional(),
  haveChild: z.boolean().optional(),
  missFamilyMoment: z.boolean().optional(),
  helpPerson: z.boolean().optional(),
  betrayPerson: z.boolean().optional(),
  upgradeHousing: z.enum(['partition', 'studio', 'owned_apartment']).optional(),
  workChatMessage: z.object({ senderNpcId: z.string(), text: z.string() }).optional(),
  privateChatMessage: z.object({ senderNpcId: z.string(), text: z.string() }).optional(),
  momentPost: z.object({ authorNpcId: z.string(), text: z.string() }).optional(),
  timelineNote: z.string().optional(),
  forceEndingId: z.string().optional(),
  shake: z.number().optional(),
  soundCue: z.enum(['desk_slam', 'message', 'coin', 'warning', 'stamp', 'boomerang']).optional(),
}).strict();

const ChoiceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  resultText: z.string().min(1),
  nextEventId: z.string().optional(),
  visibilityCondition: ConditionSchema.optional(),
  effects: EffectSchema.optional(),
}).strict();

const StoryEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(['onboarding', 'junior', 'mid_mgmt', 'expert', 'executive', 'startup', 'life', 'boomerang_mirror']),
  scene: SceneIdSchema,
  mood: MoodSchema,
  timeTag: z.string().min(1),
  speakerNpcId: z.string().min(1),
  speakerExpression: ExprSchema,
  playerExpression: ExprSchema.optional(),
  body: z.string().min(1),
  weight: z.number().positive().optional(),
  once: z.boolean().optional(),
  milestone: z.boolean().optional(),
  boomerangMirrorOf: z.string().optional(),
  condition: ConditionSchema.optional(),
  choices: z.array(ChoiceSchema).min(3).max(5),
}).strict();

export const GAME_DATASET: GameDataset = {
  companies: COMPANIES,
  npcs: NPCS,
  boomerangs: BOOMERANG_PAIRS,
  events: ALL_EVENTS,
  endings: ENDINGS,
  achievements: ACHIEVEMENTS,
};

export interface ValidationReport {
  ok: boolean;
  errors: string[];
  counts: {
    companies: number;
    npcs: number;
    boomerangs: number;
    events: number;
    endings: number;
    achievements: number;
  };
}

export function validateAllGameData(dataset: GameDataset = GAME_DATASET): ValidationReport {
  const errors: string[] = [];
  const npcIds = new Set(dataset.npcs.map((n) => n.id));
  const companyIds = new Set(dataset.companies.map((c) => c.id));
  const boomerangIds = new Set(dataset.boomerangs.map((b) => b.id));
  const endingIds = new Set(dataset.endings.map((e) => e.id));
  const eventIds = new Set<string>();

  // 规模红线
  if (dataset.npcs.length < 22) errors.push(`NPC 数量不足: ${dataset.npcs.length} < 22`);
  if (dataset.boomerangs.length < 24) errors.push(`回旋镖配对不足: ${dataset.boomerangs.length} < 24`);
  if (dataset.events.length < 180) errors.push(`独立事件数量不足: ${dataset.events.length} < 180`);
  if (dataset.endings.length < 35) errors.push(`结局数量不足: ${dataset.endings.length} < 35`);

  // 唯一性检查
  for (const ev of dataset.events) {
    if (eventIds.has(ev.id)) errors.push(`重复 event.id: ${ev.id}`);
    eventIds.add(ev.id);
  }

  // 回旋镖配对完整性
  for (const bm of dataset.boomerangs) {
    if (!eventIds.has(bm.seedEventId)) errors.push(`回旋镖 ${bm.id} seedEventId 断链: ${bm.seedEventId}`);
    if (!eventIds.has(bm.mirrorEventId)) errors.push(`回旋镖 ${bm.id} mirrorEventId 断链: ${bm.mirrorEventId}`);
    if (!npcIds.has(bm.defaultAggressorNpcId)) errors.push(`回旋镖 ${bm.id} aggressorNpcId 不存在: ${bm.defaultAggressorNpcId}`);
  }

  // 事件 Schema & 引用完整性
  const checkFlags = (flags: string[] | undefined, ctx: string) => {
    if (!flags) return;
    for (const f of flags) {
      if (!REGISTERED_FLAG_SET.has(f)) errors.push(`${ctx} 引用了未注册的 flag: ${f}`);
    }
  };

  for (const ev of dataset.events) {
    const parsed = StoryEventSchema.safeParse(ev);
    if (!parsed.success) {
      errors.push(`事件 ${ev.id} Schema 校验失败: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
      continue;
    }

    if (ev.speakerNpcId !== 'narrator' && ev.speakerNpcId !== 'player' && !npcIds.has(ev.speakerNpcId)) {
      errors.push(`事件 ${ev.id} speakerNpcId 不存在: ${ev.speakerNpcId}`);
    }
    if (ev.boomerangMirrorOf && !boomerangIds.has(ev.boomerangMirrorOf)) {
      errors.push(`事件 ${ev.id} boomerangMirrorOf 不存在: ${ev.boomerangMirrorOf}`);
    }
    checkFlags(ev.condition?.requiredFlags, `事件 ${ev.id} condition.requiredFlags`);
    checkFlags(ev.condition?.excludedFlags, `事件 ${ev.id} condition.excludedFlags`);
    if (ev.condition?.requiresBoomerangSeed && !boomerangIds.has(ev.condition.requiresBoomerangSeed)) {
      errors.push(`事件 ${ev.id} requiresBoomerangSeed 不存在: ${ev.condition.requiresBoomerangSeed}`);
    }

    const unconditionalChoices = ev.choices.filter((c) => !c.visibilityCondition);
    if (unconditionalChoices.length < 2) {
      errors.push(`事件 ${ev.id} 无条件可见选项少于 2 个，存在死选项风险`);
    }

    for (const ch of ev.choices) {
      if (ch.nextEventId && !eventIds.has(ch.nextEventId)) {
        errors.push(`事件 ${ev.id} 选项 ${ch.id} nextEventId 断链: ${ch.nextEventId}`);
      }
      checkFlags(ch.visibilityCondition?.requiredFlags, `${ev.id}.${ch.id}.vis.req`);
      checkFlags(ch.visibilityCondition?.excludedFlags, `${ev.id}.${ch.id}.vis.exc`);
      checkFlags(ch.effects?.setFlags, `${ev.id}.${ch.id}.setFlags`);
      checkFlags(ch.effects?.clearFlags, `${ev.id}.${ch.id}.clearFlags`);
      if (ch.effects?.npcMemory && !npcIds.has(ch.effects.npcMemory.npcId)) {
        errors.push(`${ev.id}.${ch.id} npcMemory.npcId 不存在: ${ch.effects.npcMemory.npcId}`);
      }
      if (ch.effects?.startJobOfferCompanyId && !companyIds.has(ch.effects.startJobOfferCompanyId)) {
        errors.push(`${ev.id}.${ch.id} startJobOfferCompanyId 不存在: ${ch.effects.startJobOfferCompanyId}`);
      }
      if (ch.effects?.recordBoomerangSeed && !boomerangIds.has(ch.effects.recordBoomerangSeed.pairId)) {
        errors.push(`${ev.id}.${ch.id} recordBoomerangSeed.pairId 不存在: ${ch.effects.recordBoomerangSeed.pairId}`);
      }
      if (ch.effects?.resolveBoomerangMirror && !boomerangIds.has(ch.effects.resolveBoomerangMirror.pairId)) {
        errors.push(`${ev.id}.${ch.id} resolveBoomerangMirror.pairId 不存在: ${ch.effects.resolveBoomerangMirror.pairId}`);
      }
      if (ch.effects?.scheduleEvents) {
        for (const se of ch.effects.scheduleEvents) {
          if (!eventIds.has(se.eventId)) {
            errors.push(`${ev.id}.${ch.id} scheduleEvents 断链: ${se.eventId}`);
          }
        }
      }
      if (ch.effects?.forceEndingId && !endingIds.has(ch.effects.forceEndingId)) {
        errors.push(`${ev.id}.${ch.id} forceEndingId 不存在: ${ch.effects.forceEndingId}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      companies: dataset.companies.length,
      npcs: dataset.npcs.length,
      boomerangs: dataset.boomerangs.length,
      events: dataset.events.length,
      endings: dataset.endings.length,
      achievements: dataset.achievements.length,
    },
  };
}
