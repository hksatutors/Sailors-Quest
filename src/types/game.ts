export type LevelGroup = 'SP' | 'JS' | 'HS';
export type SubjectMode = 'vocab' | 'grammar' | 'listening';
export type CombatStance = 'normal' | 'overcharge' | 'guard' | 'hack';
export type FactionKey = 'URC' | 'Scribes' | 'Guild' | 'Prometheus';
export type MoodOption = '好有鬥志' | '正正常常' | '攰到抽筋' | '壓力爆煲';
export type SkinSlot = 'DEFAULT' | 'SKILL' | 'SKIN1' | 'SKIN2' | 'SKIN3';

export interface RankInfo {
  level: number;
  title: string;
  icon: string;
  minExp: number;
  nextExp: number;
  nextTitle: string;
}

export interface UserData {
  studentId: string;
  name: string;
  class: string;
  coins: number;
  totalExp: number;
  weeklyExp: number;
  totalQuestions: number;
  weeklyQuestions: number;
  totalMissions: number;
  weeklyMissions: number;
  mood: MoodOption;
  tutorialCompleted?: boolean;
  dailyShiftDate?: string;
  dailyShiftDoneToday?: boolean;
  levelData?: RankInfo;
  isGuest?: boolean;
}

export interface Operator {
  cardId: string;
  nameZh: string;
  nameEn: string;
  rarity: 'SSR' | 'SR' | 'R';
  faction: string;
  factionKey: FactionKey;
  role: string;
  activeSkill: string;
  activeCode: string;
  chargeCost: number;
  passiveSkill: string;
  passiveCode: string;
  leaderAura: string;
  imageUrl: string;
  skillImageUrl: string;
  skin1Url: string;
  skin2Url: string;
  skin3Url: string;
  profile: string;
  duplicateCount?: number;
  equippedSkin?: SkinSlot;
  skinsUnlocked?: SkinSlot[];
  isNew?: boolean;
  currentStars?: number;
}

export interface SquadPresets {
  activeIndex: 1 | 2 | 3;
  preset1: string[];
  preset2: string[];
  preset3: string[];
}

export interface EnemyEntry {
  id: string;
  mode: SubjectMode;
  kind: 'minion' | 'boss';
  index: number;
  name: string;
  code: string;
  imageUrl: string;
  lore: string;
  firstKillReward: number;
}

export interface DialogueLine {
  role: string;
  text_en: string;
  text_zh?: string;
}

export interface QuestionItem {
  Question_ID: string;
  Topic?: string;
  Level?: string;
  Theme?: string;
  Modules?: string;
  Type?: string;
  type?: string;
  // Vocab fields
  Vocabulary?: string;
  POS?: string;
  Part_of_Speech?: string;
  Root?: string;
  Meaning?: string;
  Example?: string;
  Collocation?: string;
  Derivative?: string;
  // Grammar / Listening fields
  Question?: string;
  question?: string;
  Answer?: string;
  answer?: string;
  Distractors?: string;
  distractors?: string;
  Explanation?: string;
  explanation?: string;
  Translation?: string;
  translation?: string;
  Dialogue?: string;
  dialogue?: string;
  audioUrl?: string;
  ImageUrl?: string;
  // Runtime tags
  _mode?: SubjectMode;
  _isDue?: boolean;
  _isNemesis?: boolean;
}

export interface MissionArcAct {
  act: number;
  speaker: 'lyra' | 'kael';
  stageType: 'vocab' | 'grammar' | 'listening' | 'boss';
  storyText: string;
  branchEvent?: {
    prompt: string;
    choiceA: string;
    choiceB: string;
  };
}

export interface MissionArc {
  arcId: string;
  sectorCode: string;
  titleZh: string;
  titleEn: string;
  openingBriefing: string;
  acts: MissionArcAct[];
  bossTaunt: string;
  victoryReport: string;
}

export interface SectorInfo {
  sectorId: string;
  sectorCode: string;
  theme: string;
  level: string;
  levelGroup: LevelGroup;
  vocabModules: string[];
  grammarModules: string[];
  listeningModules: string[];
  vocabCount: number;
  grammarCount: number;
  listeningCount: number;
  dueCount: number;
  nemesisCount: number;
  previewImage: string;
  arc: MissionArc | null;
}

export interface BountyTask {
  kind: 'cloze' | 'evidence' | 'tense_dial' | 'debrief_field';
  slot?: number;
  label?: string;
  baseVerb?: string;
  timeCue?: string;
  prompt?: string;
  targetSentenceIndex?: number;
  answer: string;
  options?: string[];
  trapNote?: string;
  hint?: string;
  explanation?: string;
}

export interface WeeklyBountyData {
  bountyId: string;
  weekKey: string;
  levelGroup: LevelGroup;
  modules: string;
  title: string;
  theme: string;
  bountyType: 'CLOZE_EVIDENCE' | 'TENSE_DIAL' | 'AGENT_DEBRIEF';
  briefingZh: string;
  passage: string;
  sentences: string[];
  dialogue: DialogueLine[];
  tasks: BountyTask[];
  audioUrl: string;
  imageUrl: string;
  rewardCoins: number;
  rewardExp: number;
}

export interface ClassCoopInfo {
  className: string;
  completedCount: number;
  totalStudents: number;
  targetCount: number;
  progressPercent: number;
  milestoneReached: boolean;
}

export interface OperatorTrustRecord {
  xp: number;
  level: number; // 1..10
  unlockedSkins: SkinSlot[];
  equippedSkin: SkinSlot;
}

export interface SectorProgressRecord {
  stars: number; // 0..3
  clearedNodes: string[];
  branchPath: string[];
  purification: number; // 0..100
}

export interface PlayerProgress {
  studentId: string;
  featuredOperatorId: string;
  featuredSkinId: SkinSlot;
  equippedTitle: string;
  pinnedMedals: string[];
  sectorProgress: Record<string, SectorProgressRecord>;
  operatorTrust: Record<string, OperatorTrustRecord>;
  compendium: {
    defeatedEnemies: Record<string, number>;
    firstKillsClaimed: string[];
  };
  achievements: {
    unlockedIds: string[];
    stats: {
      totalShifts?: number;
      nemesisDefeated?: number;
      perfectStrikes?: number;
      bossesDefeated?: number;
      bountiesCleared?: number;
      freeCommandsPassed?: number;
      vocabMastered?: number;
    };
  };
  attendance: {
    dates: string[];
    streak: number;
    freezeMonth: string;
    freezeRemaining: number;
    dailyShiftDate?: string;
  };
}

export interface AchievementDef {
  id: string;
  category: 'mastery' | 'habit' | 'rpg' | 'class';
  icon: string;
  title: string;
  captainTitleReward: string;
  desc: string;
  rewardCoins: number;
  accent: string;
}

export interface LiveEventItem {
  eventId: string;
  title: string;
  bannerText: string;
  themeAccent: string;
  coinMultiplier: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  totalExp: number;
  weeklyExp: number;
  rankData: { level: number; title: string; icon: string };
  equippedTitle?: string;
  pinnedMedals?: string[];
}

export interface ShopVoucher {
  itemName: string;
  code: string;
  time: string;
  isVirtual?: boolean;
}
