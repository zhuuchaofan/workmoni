import { dealTurnActions } from './actions';
import type { EndingReport, GameSettings, GameState, MetaState, PastLifeRecord } from './types';

export const SCHEMA_VERSION = 2;

const AUTO_KEY = 'workmoni_v2_auto';
const SLOT_PREFIX = 'workmoni_v2_slot_';
const META_KEY = 'workmoni_v2_meta';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  rainEnabled: true,
  textSpeed: 'normal',
  skipReadEnabled: false,
  payslipOnlyMajor: false,
};

export function createDefaultMeta(): MetaState {
  return {
    schemaVersion: SCHEMA_VERSION,
    pastLives: [],
    unlockedEndings: [],
    unlockedAchievements: [],
    readEventIds: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * 存档迁移与基础结构校验（支持将 V1/旧 V2 缺字段存档平滑补齐到最新 schemaVersion 2，并自愈开局 seenEvents）。
 */
export function migrateSave(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!obj.profile || !obj.stats || !obj.economy) return null;

  const state = structuredClone(obj) as Partial<GameState>;
  state.schemaVersion = SCHEMA_VERSION;
  state.rngState = typeof state.rngState === 'number' && Number.isFinite(state.rngState) ? state.rngState : 123456;
  state.initialSeed = typeof state.initialSeed === 'number' ? state.initialSeed : state.rngState;
  state.flags = Array.isArray(state.flags) ? state.flags : [];
  state.seenEvents = Array.isArray(state.seenEvents) ? state.seenEvents : [];
  state.delayedQueue = Array.isArray(state.delayedQueue) ? state.delayedQueue : [];
  state.evidence = Array.isArray(state.evidence) ? state.evidence : [];
  state.chats = Array.isArray(state.chats) ? state.chats : [];
  state.moments = Array.isArray(state.moments) ? state.moments : [];
  state.timeline = Array.isArray(state.timeline) ? state.timeline : [];
  state.jobOffers = Array.isArray(state.jobOffers) ? state.jobOffers : [];
  state.boomerangSeeds = state.boomerangSeeds && typeof state.boomerangSeeds === 'object' ? state.boomerangSeeds : {};
  state.boomerangResolved =
    state.boomerangResolved && typeof state.boomerangResolved === 'object' ? state.boomerangResolved : {};
  state.npcs = state.npcs && typeof state.npcs === 'object' ? state.npcs : {};
  state.actionsTakenThisTurn = Array.isArray(state.actionsTakenThisTurn) ? state.actionsTakenThisTurn : [];
  state.lastTurnActions = Array.isArray(state.lastTurnActions) ? state.lastTurnActions : [];
  state.rerollActionsLeft = typeof state.rerollActionsLeft === 'number' ? state.rerollActionsLeft : 1;
  state.hidden = state.hidden ?? {
    scapegoatRisk: 25,
    replaceability: 45,
    bossSuspicion: 15,
    faction: 0,
    exploitation: 25,
    morality: 65,
    ambition: 50,
    deterrence: 15,
    subordinateLoyalty: 50,
    promiseCredibility: 65,
  };
  if (typeof state.turn !== 'number') state.turn = 1;
  if (!state.phase) state.phase = 'action';

  // 旧存档自愈：防止入职或推进后再次抽回第一天面试/入职事件
  const addSeen = (id: string) => {
    if (!state.seenEvents!.includes(id)) state.seenEvents!.push(id);
  };
  if ((state.turn ?? 1) > 1 || state.employed || (state.tier && state.tier !== 'P0')) {
    addSeen('ev_onb_01_first_interview');
    addSeen('ev_onb_02_offer_talk');
  }
  if ((state.economy?.monthsAtCurrentCompany ?? 0) >= 1) {
    addSeen('ev_onb_05_flat_family');
    addSeen('ev_onb_08_first_badge');
  }

  const fullState = state as GameState;
  if (!Array.isArray(fullState.availableActions) || fullState.availableActions.length === 0) {
    fullState.availableActions = dealTurnActions(fullState);
  }
  return fullState;
}

export function saveAuto(state: GameState): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const payload = { ...state, schemaVersion: SCHEMA_VERSION, lastSavedAt: new Date().toISOString() };
    storage.setItem(AUTO_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadAuto(): GameState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const text = storage.getItem(AUTO_KEY);
    if (!text) return null;
    return migrateSave(JSON.parse(text));
  } catch {
    return null;
  }
}

export function clearAuto(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTO_KEY);
  } catch {
    // ignore
  }
}

export function saveSlot(slotIndex: 0 | 1 | 2, state: GameState): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const payload = { ...state, schemaVersion: SCHEMA_VERSION, lastSavedAt: new Date().toISOString() };
    storage.setItem(`${SLOT_PREFIX}${slotIndex}`, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadSlot(slotIndex: 0 | 1 | 2): GameState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const text = storage.getItem(`${SLOT_PREFIX}${slotIndex}`);
    if (!text) return null;
    return migrateSave(JSON.parse(text));
  } catch {
    return null;
  }
}

export function getSlotSummaries(): (null | {
  name: string;
  age: number;
  year: number;
  month: number;
  tier: string;
  companyName: string;
  cash: number;
  lastSavedAt: string;
})[] {
  return [0, 1, 2].map((i) => {
    const s = loadSlot(i as 0 | 1 | 2);
    if (!s) return null;
    return {
      name: s.profile.name,
      age: s.age,
      year: s.year,
      month: s.month,
      tier: s.tier,
      companyName: s.companyName,
      cash: s.economy.cash,
      lastSavedAt: s.lastSavedAt ?? '',
    };
  });
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(
    {
      exportFormat: 'workmoni-v2-save',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

export function importSaveJson(jsonText: string): { ok: true; state: GameState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const candidate = parsed.state ?? parsed;
    const migrated = migrateSave(candidate);
    if (!migrated) {
      return { ok: false, error: '存档结构无效或缺少核心字段。' };
    }
    return { ok: true, state: migrated };
  } catch {
    return { ok: false, error: 'JSON 格式解析失败，请检查文件内容。' };
  }
}

export function loadMeta(): MetaState {
  const storage = getStorage();
  if (!storage) return createDefaultMeta();
  try {
    const raw = storage.getItem(META_KEY);
    if (!raw) return createDefaultMeta();
    const parsed = JSON.parse(raw) as Partial<MetaState>;
    return {
      schemaVersion: SCHEMA_VERSION,
      pastLives: Array.isArray(parsed.pastLives) ? parsed.pastLives : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      readEventIds: Array.isArray(parsed.readEventIds) ? parsed.readEventIds : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultMeta();
  }
}

export function saveMeta(meta: MetaState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(META_KEY, JSON.stringify({ ...meta, schemaVersion: SCHEMA_VERSION }));
  } catch {
    // ignore
  }
}

export function clearAllData(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTO_KEY);
    storage.removeItem(META_KEY);
    for (const i of [0, 1, 2]) {
      storage.removeItem(`${SLOT_PREFIX}${i}`);
    }
  } catch {
    // ignore
  }
}

export function recordCompletedLife(
  meta: MetaState,
  state: GameState,
  report: EndingReport,
  primaryTitle: string,
): MetaState {
  const past: PastLifeRecord = {
    id: `life_${Date.now()}_${state.initialSeed}`,
    name: state.profile.name,
    primaryEndingId: report.primaryEndingId,
    endingTitle: primaryTitle,
    finalAge: report.finalAge,
    highestTier: report.highestTier,
    netWorth: report.netWorth,
    boomerangRepeatCount: report.boomerangRepeatCount,
    boomerangBreakCount: report.boomerangBreakCount,
    completedAtIso: report.completedAtIso,
  };
  const unlockedEndings = Array.from(new Set([...meta.unlockedEndings, ...report.endingIds]));
  const nextMeta: MetaState = {
    ...meta,
    pastLives: [past, ...meta.pastLives].slice(0, 30),
    unlockedEndings,
  };
  saveMeta(nextMeta);
  return nextMeta;
}
