export type CareerTier =
  | 'P0'
  | 'P1'
  | 'P2'
  | 'P3'
  | 'M1'
  | 'M2'
  | 'M3'
  | 'M4'
  | 'M5'
  | 'T3'
  | 'T4'
  | 'T5'
  | 'S';

export type CareerTrack = 'ic' | 'management' | 'expert' | 'startup';

export type Gender = 'male' | 'female' | 'nonbinary';
export type Major = 'cs' | 'finance' | 'design' | 'media' | 'mech' | 'mgmt';
export type FamilyBackground = 'working_class' | 'small_town' | 'middle_class' | 'debt_family';
export type Personality = 'pragmatic' | 'idealistic' | 'ambitious' | 'cautious' | 'slacker';

export type MacroCycle = 'boom' | 'stable' | 'winter';
export type CompanyStatus = 'hypergrowth' | 'healthy' | 'stagnant' | 'cost_cutting' | 'crisis';

export type SceneId =
  | 'dorm'
  | 'rental_room'
  | 'interview_room'
  | 'subway'
  | 'open_office'
  | 'pantry'
  | 'late_office'
  | 'manager_office'
  | 'boardroom'
  | 'hospital_ward'
  | 'family_living'
  | 'startup_office'
  | 'arbitration_hall';

export type LightingMood =
  | 'morning'
  | 'noon'
  | 'dusk'
  | 'night'
  | 'rain_night'
  | 'hospital'
  | 'projection';

export type Expression =
  | 'neutral'
  | 'smile'
  | 'angry'
  | 'anxious'
  | 'exhausted'
  | 'smug'
  | 'shocked';

export type HousingLevel = 'partition' | 'studio' | 'owned_apartment';

export type VisibleStatKey =
  | 'competence'
  | 'communication'
  | 'management'
  | 'network'
  | 'bossApproval'
  | 'peerRep'
  | 'health'
  | 'sanity'
  | 'family'
  | 'happiness';

export type HiddenStatKey =
  | 'scapegoatRisk'
  | 'replaceability'
  | 'bossSuspicion'
  | 'faction'
  | 'exploitation'
  | 'morality'
  | 'ambition'
  | 'deterrence'
  | 'subordinateLoyalty'
  | 'promiseCredibility';

export type VisibleStats = Record<VisibleStatKey, number>;
export type HiddenStats = Record<HiddenStatKey, number>;

export type EvidenceKind = 'email_cc' | 'chat_screenshot' | 'audio_memo' | 'raw_draft';
export type DisputeType = 'blame' | 'pip' | 'transfer' | 'arbitration';

export interface EvidenceItem {
  id: string;
  kind: EvidenceKind;
  title: string;
  summary: string;
  companyId: string;
  companyName: string;
  year: number;
  month: number;
  power: number;
  tags: DisputeType[];
  sourceEventId: string;
}

export interface NpcMemoryEntry {
  year: number;
  month: number;
  eventId: string;
  sentiment: 'helped' | 'harmed' | 'blamed' | 'favored' | 'neutral';
  summary: string;
}

export interface NpcAppearance {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'parted' | 'long' | 'bun' | 'buzz' | 'balding' | 'bob' | 'curly';
  outfit: string;
  accent: string;
  glasses?: 'none' | 'round' | 'square' | 'half';
  facialHair?: 'none' | 'stubble' | 'mustache';
  ageLines?: boolean;
  voicePitch: number;
}

export interface NpcTemplate {
  id: string;
  name: string;
  gender: Gender;
  roleTitle: string;
  initialCompanyId: string;
  initialTier: CareerTier;
  category: 'boss' | 'colleague' | 'hr' | 'exec' | 'junior' | 'family' | 'external' | 'startup';
  personality: string;
  interest: string;
  catchphrase: string;
  appearance: NpcAppearance;
  trajectoryNote: string;
  initialAffinity: number;
}

export interface NpcState {
  id: string;
  currentRole: string;
  currentCompanyName: string;
  currentTier: CareerTier;
  status: 'active' | 'promoted' | 'laid_off' | 'jumped' | 'founded' | 'retired' | 'hospitalized';
  married: boolean;
  affinity: number;
  memories: NpcMemoryEntry[];
}

export type BoomerangChoiceRole = 'seed' | 'mirror_repeat' | 'mirror_break';

export interface BoomerangSeedRecord {
  pairId: string;
  year: number;
  month: number;
  age: number;
  scene: SceneId;
  aggressorName: string;
  aggressorRole: string;
  quote: string;
  playerFeeling: string;
  playerChoiceText: string;
}

export interface BoomerangPairDef {
  id: string;
  title: string;
  theme: string;
  seedEventId: string;
  mirrorEventId: string;
  defaultAggressorNpcId: string;
  defaultQuote: string;
  defaultFeeling: string;
  mirrorSummaryRepeat: string;
  mirrorSummaryBreak: string;
}

export interface BoomerangFlashbackState {
  pairId: string;
  mode: 'repeat' | 'break';
  seedYear: number;
  seedAge: number;
  aggressorName: string;
  aggressorRole: string;
  seedQuote: string;
  playerFeeling: string;
  currentQuote: string;
}

export interface CompanyTemplate {
  id: string;
  name: string;
  industry: string;
  pitch: string;
  hiddenTruth: string;
  baseSalaryMultiplier: number;
  housingFundRate: number;
  overtimeLevel: 1 | 2 | 3 | 4; // 4 = 强制996
  politicsLevel: 1 | 2 | 3 | 4;
  stability: number; // 0-100
  bonusMonthsBase: number;
  minTierRank: number;
  preferredTrack: 'any' | 'management' | 'expert';
}

export interface PayslipRecord {
  id: string;
  year: number;
  month: number;
  age: number;
  companyName: string;
  tier: CareerTier;
  baseSalary: number;
  perfBonus: number;
  yearEndBonus: number;
  overtimePay: number;
  grossPay: number;
  pension: number;
  medical: number;
  unemployment: number;
  housingFundPersonal: number;
  housingFundCompany: number;
  specialDeduction: number;
  incomeTax: number;
  netPay: number;
  rentOrMortgage: number;
  livingCost: number;
  otherExpense: number;
  netCashFlow: number;
  overtimeHours: number;
  comment: string;
  hasMajorChange: boolean;
}

export interface NetWorthPoint {
  year: number;
  month: number;
  cash: number;
  investments: number;
  debt: number;
  netWorth: number;
}

export interface StartupState {
  active: boolean;
  companyName: string;
  stage: 'seed' | 'series_a' | 'profitable' | 'ipo' | 'bankrupt' | 'acquired';
  companyCash: number;
  monthlyRevenue: number;
  monthlyBurn: number;
  teamSize: number;
  equityPct: number;
  monthsRun: number;
  fundingRounds: number;
  hasVetoClause: boolean;
}

export interface EconomyState {
  cash: number;
  safeInvest: number; // 稳健理财
  stockInvest: number; // 股票基金
  stockCostBasis: number;
  housing: HousingLevel;
  rentMonthly: number;
  mortgageBalance: number;
  mortgageMonthly: number;
  mortgageMonthsLeft: number;
  carLoanBalance: number;
  carLoanMonthly: number;
  carLoanMonthsLeft: number;
  married: boolean;
  hasChild: boolean;
  childAgeMonths: number;
  parentsNeedCare: boolean;
  housingFundTotal: number;
  totalIncome: number;
  totalTaxPaid: number;
  monthlyBaseSalary: number;
  lastJobChangeYear: number;
  monthsAtCurrentCompany: number;
  payslips: PayslipRecord[];
  netWorthHistory: NetWorthPoint[];
  startup: StartupState;
  bankCardLast4: string;
}

export interface ChatMessage {
  id: string;
  channel: 'work_group' | 'private';
  threadId: string;
  threadTitle: string;
  senderNpcId: string | 'system' | 'player';
  senderName: string;
  text: string;
  year: number;
  month: number;
  unread: boolean;
  replyOptions?: { id: string; label: string; replyText: string; npcResponse?: string; familyDelta?: number; peerDelta?: number; sanityDelta?: number }[];
}

export interface MomentPost {
  id: string;
  authorNpcId: string | 'player';
  authorName: string;
  authorRole: string;
  text: string;
  year: number;
  month: number;
  likes: number;
  likedByPlayer: boolean;
  comments: { authorName: string; text: string }[];
}

export interface TimelineEntry {
  year: number;
  month: number;
  age: number;
  category: 'career' | 'life' | 'finance' | 'boomerang' | 'evidence' | 'startup';
  text: string;
}

export type FreeTimeActionId =
  // 待业求职期专属 (5)
  | 'polish_resume'
  | 'mock_interview'
  | 'ask_alumni'
  | 'gig_transition'
  | 'cheap_meal_prep'
  // 基层与通用打工人 (8)
  | 'upskill'
  | 'automate'
  | 'weekly_ppt_polish'
  | 'pantry_gossip'
  | 'gather_evidence'
  | 'headhunter_network'
  | 'side_hustle'
  | 'office_politics'
  // 管理线 M1–M5 专属 (5)
  | 'one_on_one'
  | 'cut_useless_meetings'
  | 'cross_dept_alliance'
  | 'talent_poach'
  | 'board_narrative'
  // 专家线 T3–T5 专属 (4)
  | 'pay_tech_debt'
  | 'write_tech_column'
  | 'arch_workshop'
  | 'industry_closed_salon'
  // 自主创业线 S 专属 (5)
  | 'pitch_vc_roadshow'
  | 'founder_close_deal'
  | 'chase_client_payment'
  | 'trim_company_burn'
  | 'late_bbq_team'
  // 跨阶段生活/婚育/房贷/危机 (9)
  | 'slack_recover'
  | 'fitness_checkup'
  | 'night_river_walk'
  | 'romance_date'
  | 'spouse_cook_together'
  | 'kid_weekend_park'
  | 'parents_care_call'
  | 'prepay_mortgage_chunk'
  | 'study_labor_arbitration';

export type FreeTimeActionGroup = 'core' | 'life' | 'flex';

export interface FreeTimeActionDef {
  id: FreeTimeActionId;
  label: string;
  subtitle: string;
  badge: string;
  group: FreeTimeActionGroup;
  icon: string;
  energyCost: number;
  moneyCost: number;
  minTierRank?: number;
  requiresEmployed?: boolean;
  tags: string[];
}

export interface ConditionSpec {
  minAge?: number;
  maxAge?: number;
  minRank?: number;
  maxRank?: number;
  employed?: boolean;
  tracks?: CareerTrack[];
  tiers?: CareerTier[];
  requiredFlags?: string[];
  excludedFlags?: string[];
  macroCycles?: MacroCycle[];
  companyStatuses?: CompanyStatus[];
  minCash?: number;
  maxCash?: number;
  hasMortgage?: boolean;
  married?: boolean;
  hasChild?: boolean;
  startupActive?: boolean;
  minStats?: Partial<VisibleStats>;
  maxStats?: Partial<VisibleStats>;
  minHidden?: Partial<HiddenStats>;
  maxHidden?: Partial<HiddenStats>;
  requiredEvidenceTag?: DisputeType;
  requiresBoomerangSeed?: string;
  excludedBoomerangResolved?: string;
  minCompanyMonths?: number;
  maxCompanyMonths?: number;
  minStartupMonths?: number;
  actionBias?: FreeTimeActionId[];
  npcIdPresent?: string;
  minNpcAffinity?: number;
  maxNpcAffinity?: number;
}

export interface ScheduledEventItem {
  eventId: string;
  delayTurns: number;
  priority?: number;
}

export interface ChoiceEffect {
  stats?: Partial<VisibleStats>;
  hidden?: Partial<HiddenStats>;
  cashDelta?: number;
  salaryPctDelta?: number;
  overtimeHours?: number;
  setFlags?: string[];
  clearFlags?: string[];
  addEvidence?: Omit<EvidenceItem, 'companyId' | 'companyName' | 'year' | 'month' | 'sourceEventId'>;
  npcMemory?: {
    npcId: string;
    sentiment: NpcMemoryEntry['sentiment'];
    affinityDelta: number;
    summary: string;
  };
  scheduleEvents?: ScheduledEventItem[];
  recordBoomerangSeed?: {
    pairId: string;
    aggressorNpcId?: string;
    aggressorNameOverride?: string;
    aggressorRoleOverride?: string;
    quote: string;
    feeling: string;
  };
  resolveBoomerangMirror?: {
    pairId: string;
    role: 'repeat' | 'break';
    currentQuote: string;
  };
  promotionAttempt?: 'management' | 'expert' | 'auto' | 'none';
  startJobOfferCompanyId?: string;
  triggerLayoff?: {
    forcedMode?: 'N+1' | '2N' | 'none' | 'dispute';
  };
  triggerArbitration?: boolean;
  startStartup?: {
    companyName?: string;
    seedCapital?: number;
  };
  startupDelta?: {
    cashDelta?: number;
    revenueDelta?: number;
    burnDelta?: number;
    teamDelta?: number;
    equityDelta?: number;
    stage?: StartupState['stage'];
    vetoClause?: boolean;
  };
  buyHouse?: {
    price: number;
    downPaymentPct: number;
  };
  marry?: boolean;
  haveChild?: boolean;
  missFamilyMoment?: boolean;
  helpPerson?: boolean;
  betrayPerson?: boolean;
  upgradeHousing?: HousingLevel;
  workChatMessage?: {
    senderNpcId: string | 'system';
    text: string;
  };
  privateChatMessage?: {
    senderNpcId: string;
    text: string;
  };
  momentPost?: {
    authorNpcId: string;
    text: string;
  };
  timelineNote?: string;
  forceEndingId?: string;
  shake?: number;
  soundCue?: 'desk_slam' | 'message' | 'coin' | 'warning' | 'stamp' | 'boomerang';
}

export interface EventChoice {
  id: string;
  text: string;
  resultText: string;
  nextEventId?: string;
  visibilityCondition?: ConditionSpec;
  effects?: ChoiceEffect;
}

export type EventCategory =
  | 'onboarding'
  | 'junior'
  | 'mid_mgmt'
  | 'expert'
  | 'executive'
  | 'startup'
  | 'life'
  | 'boomerang_mirror';

export interface StoryEvent {
  id: string;
  title: string;
  category: EventCategory;
  scene: SceneId;
  mood: LightingMood;
  timeTag: string;
  speakerNpcId: string | 'narrator' | 'player';
  speakerExpression: Expression;
  playerExpression?: Expression;
  body: string;
  weight?: number;
  once?: boolean;
  milestone?: boolean;
  boomerangMirrorOf?: string;
  condition?: ConditionSpec;
  choices: EventChoice[];
}

export interface EndingDef {
  id: string;
  title: string;
  subtitle: string;
  category: 'career' | 'wealth' | 'life' | 'moral' | 'startup' | 'health' | 'hidden';
  hidden?: boolean;
  stampText: string;
  epilogueTemplate: string;
  unlockHint: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  hidden?: boolean;
}

export interface JobOffer {
  id: string;
  companyId: string;
  companyName: string;
  tier: CareerTier;
  monthlySalary: number;
  pitch: string;
  hiddenTruth: string;
  requiresNetwork?: number;
}

export interface PlayerProfile {
  name: string;
  gender: Gender;
  major: Major;
  familyBackground: FamilyBackground;
  personality: Personality;
}

export interface GameCounters {
  totalTurns: number;
  overtimeHours: number;
  companyChanges: number;
  layoffCount: number;
  helpedCount: number;
  betrayedCount: number;
  missedFamilyMoments: number;
  boomerangRepeatCount: number;
  boomerangBreakCount: number;
  arbitrationWins: number;
  evidenceCollected: number;
  highestTier: CareerTier;
  peakNetWorth: number;
  workYears: number;
}

export interface DelayedQueueEntry {
  eventId: string;
  triggerTurn: number;
  priority: number;
}

export interface PendingEventOutcome {
  choiceText: string;
  resultText: string;
  nextEventId?: string;
  evidenceGained?: string;
  specialNote?: string;
  flashback?: BoomerangFlashbackState;
}

export interface EndingReport {
  primaryEndingId: string;
  endingIds: string[];
  finalAge: number;
  finalYear: number;
  finalMonth: number;
  highestTier: CareerTier;
  workYears: number;
  totalIncome: number;
  netWorth: number;
  overtimeHours: number;
  companyChanges: number;
  layoffCount: number;
  helpedCount: number;
  betrayedCount: number;
  missedFamilyMoments: number;
  boomerangRepeatCount: number;
  boomerangBreakCount: number;
  peerQuote: string;
  subordinateQuote: string;
  roastComment: string;
  completedAtIso: string;
}

export type TurnPhase = 'action' | 'event' | 'outcome' | 'ended';

export interface GameState {
  schemaVersion: 2;
  rngState: number;
  initialSeed: number;
  profile: PlayerProfile;
  year: number;
  month: number;
  day: number;
  age: number;
  turn: number;
  phase: TurnPhase;
  actionPointsMax: number;
  actionPointsLeft: number;
  actionsTakenThisTurn: FreeTimeActionId[];
  availableActions: FreeTimeActionId[];
  lastTurnActions: FreeTimeActionId[];
  rerollActionsLeft: number;
  forcedOvertimePenalty: boolean;
  macroCycle: MacroCycle;
  companyId: string;
  companyName: string;
  companyStatus: CompanyStatus;
  employed: boolean;
  tier: CareerTier;
  kpi: number;
  stats: VisibleStats;
  hidden: HiddenStats;
  flags: string[];
  seenEvents: string[];
  delayedQueue: DelayedQueueEntry[];
  currentEventId: string | null;
  pendingOutcome: PendingEventOutcome | null;
  lastActionFeedback: string | null;
  evidence: EvidenceItem[];
  npcs: Record<string, NpcState>;
  boomerangSeeds: Record<string, BoomerangSeedRecord>;
  boomerangResolved: Record<string, 'repeat' | 'break'>;
  economy: EconomyState;
  chats: ChatMessage[];
  moments: MomentPost[];
  timeline: TimelineEntry[];
  jobOffers: JobOffer[];
  counters: GameCounters;
  activeFlashback: BoomerangFlashbackState | null;
  pendingPayslipModal: PayslipRecord | null;
  endingReport: EndingReport | null;
  lastShake: number;
  lastSoundCue: string | null;
  lastSavedAt?: string;
}

export interface PastLifeRecord {
  id: string;
  name: string;
  primaryEndingId: string;
  endingTitle: string;
  finalAge: number;
  highestTier: CareerTier;
  netWorth: number;
  boomerangRepeatCount: number;
  boomerangBreakCount: number;
  completedAtIso: string;
}

export interface GameSettings {
  sfxEnabled: boolean;
  rainEnabled: boolean;
  textSpeed: 'slow' | 'normal' | 'fast' | 'instant';
  skipReadEnabled: boolean;
  payslipOnlyMajor: boolean;
}

export interface MetaState {
  schemaVersion: 2;
  pastLives: PastLifeRecord[];
  unlockedEndings: string[];
  unlockedAchievements: string[];
  readEventIds: string[];
  settings: GameSettings;
}
