import { API_URL, calculateRank, normalizeOperator, normalizeR2Url } from '../config/assets';
import {
  DEMO_OPERATORS,
  DEMO_SECTORS,
  DEMO_WEEKLY_BOUNTY,
  getDemoPack,
} from '../config/demoData';
import { getFullModePack } from '../config/episodesData';
import type {
  DetectiveCaseEpisode,
  GateEpisode,
  LoungeEpisode,
  RadioOpEpisode,
} from '../types/episodes';
import type {
  ClassCoopInfo,
  LeaderboardEntry,
  LevelGroup,
  LiveEventItem,
  MoodOption,
  Operator,
  PlayerProgress,
  QuestionItem,
  SectorInfo,
  SquadPresets,
  SubjectMode,
  UserData,
  WeeklyBountyData,
} from '../types/game';

export interface AdminClassItem {
  className: string;
  modules: string[];
}

export interface AdminModuleInfo {
  tag: string;
  kinds: string[];
  totalRows: number;
}

export interface AdminStudentItem {
  studentId: string;
  name: string;
  className: string;
  coins: number;
  totalExp: number;
  lowMoodDays: number;
  lastLoginDate: string;
  isOnlineToday: boolean;
  whatsappUrl: string;
}

export interface AdminClassReport {
  className: string;
  totalStudents: number;
  onlineToday: number;
  bountyDoneCount: number;
  top5Wrong: Array<{
    qId: string;
    missionType: string;
    wrongCount: number;
    studentCount: number;
  }>;
}

export interface AdminVoucherItem {
  rowIndex: number;
  time: string;
  studentId: string;
  studentName: string;
  itemName: string;
  cost: number;
  status: string;
  code: string;
}

export interface AdminReportItem {
  rowIndex: number;
  time: string;
  studentId: string;
  studentName: string;
  missionType: string;
  questionId: string;
  issueType: string;
  note: string;
  status: string;
}

export type AudioAuditSheetName =
  | 'Lounge_Orders'
  | 'Weekly_Cases'
  | 'Vocab_Pool'
  | 'Radio_Ops'
  | 'Gate_Reports'
  | 'Listening_Pool';

export interface ListeningAudioSheetSummary {
  sheetName: AudioAuditSheetName;
  displayName: string;
  total: number;
  r2Ok: number;
  driveOnly: number;
  missing: number;
}

export interface ListeningAudioMissingItem {
  sheetName: AudioAuditSheetName;
  rowIndex: number;
  id: string;
  level: string;
  module: string;
  label: string;
  status: 'MISSING' | 'DRIVE_ONLY';
  hasDialogue: boolean;
}

export interface ListeningAudioAuditResult {
  success: boolean;
  message?: string;
  r2Configured?: boolean;
  totalR2Ok: number;
  totalDriveOnly: number;
  totalMissing: number;
  summary: ListeningAudioSheetSummary[];
  missingItems: ListeningAudioMissingItem[];
}

export interface DemoAudioLevelSummary {
  level: 'SP' | 'JS' | 'HS' | 'SYS';
  total: number;
  exists: number;
  missing: number;
}

export interface DemoAudioItem {
  key: string;
  level: 'SP' | 'JS' | 'HS' | 'SYS';
  category: 'ONBOARD' | 'VOCAB' | 'RADIO' | 'LOUNGE' | 'CASE' | 'IDIOM' | 'BOSS';
  label: string;
  exists: boolean;
  httpCode: number;
}

export interface DemoAudioAuditResult {
  success: boolean;
  message?: string;
  total: number;
  totalExists: number;
  totalMissing: number;
  byLevel: DemoAudioLevelSummary[];
  items: DemoAudioItem[];
}

export interface AdminOverviewData {
  todayStr: string;
  weekKey: string;
  classes: AdminClassItem[];
  availableModules: AdminModuleInfo[];
  students: AdminStudentItem[];
  classReports: AdminClassReport[];
  vouchers: AdminVoucherItem[];
  reports: AdminReportItem[];
}

const LONG_GAS_ACTIONS = new Set([
  'adminGenerateUnitV3',
  'adminExtractMaterialV3',
  'adminMigrateGrammarV3',
  'adminMigrateListeningV3',
  'adminBackfillListeningAudio',
  'adminGenerateDemoAudio',
  'adminAuditDemoAudio',
  'adminAuditListeningAudio',
]);

async function postGas<T = Record<string, unknown>>(payload: Record<string, unknown>): Promise<T> {
  const action = String(payload.action || '');
  const timeoutMs = LONG_GAS_ACTIONS.has(action) ? 120000 : 28000;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text();
    const normalizedText = normalizeR2Url(text);
    try {
      return JSON.parse(normalizedText) as T;
    } catch {
      throw new Error(`伺服器回傳非 JSON 格式 (HTTP ${res.status})`);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('伺服器連線逾時，請檢查網絡後重試');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export const apiClient = {
  async loginUser(id: string, pin: string, mood: MoodOption) {
    return postGas<{ success: boolean; message?: string; data?: UserData }>({
      action: 'loginUser',
      id,
      pin,
      mood,
    });
  },

  async fetchPlayerProfile(studentId: string, isGuest = false) {
    if (isGuest || !studentId) return { success: false as const, data: undefined as UserData | undefined };
    try {
      return await postGas<{ success: boolean; data?: UserData; message?: string }>({
        action: 'fetchPlayerProfile',
        studentId,
      });
    } catch {
      return { success: false as const, data: undefined as UserData | undefined };
    }
  },

  async fetchOperatorPool(_isGuest = false): Promise<Operator[]> {
    // 無論正式帳號定訪客試玩，一律優先以唯讀方式從 Content_DB -> Operator_Pool 讀取真實幹員卡池！
    try {
      const res = await postGas<{ success: boolean; operators?: Record<string, unknown>[] }>({
        action: 'getOperatorPool',
      });
      if (res.success && Array.isArray(res.operators) && res.operators.length > 0) {
        return res.operators.map(normalizeOperator);
      }
    } catch {}
    return DEMO_OPERATORS;
  },

  async fetchSquadAndInventory(studentId: string, isGuest = false): Promise<{ inventory: Operator[]; squadPresets: SquadPresets }> {
    if (isGuest) {
      return {
        inventory: DEMO_OPERATORS,
        squadPresets: { activeIndex: 1, preset1: DEMO_OPERATORS.map((o) => o.cardId), preset2: [], preset3: [] },
      };
    }
    const res = await postGas<{
      success: boolean;
      inventory?: Record<string, unknown>[];
      squadPresets?: SquadPresets;
    }>({
      action: 'fetchSquadAndInventory',
      studentId,
    });
    return {
      inventory: (res.inventory || []).map(normalizeOperator),
      squadPresets: res.squadPresets || { activeIndex: 1, preset1: [], preset2: [], preset3: [] },
    };
  },

  async saveSquadPresets(studentId: string, presets: SquadPresets, isGuest = false) {
    if (isGuest) return { success: true };
    return postGas<{ success: boolean }>({
      action: 'saveSquadPresets',
      studentId,
      activeIndex: presets.activeIndex,
      preset1: presets.preset1,
      preset2: presets.preset2,
      preset3: presets.preset3,
    });
  },

  async recruitOperators(
    studentId: string,
    pullCount: 1 | 10,
    isGuest = false,
    guestContext?: { pool: Operator[]; inventory: Operator[] }
  ) {
    if (isGuest) {
      const pool = guestContext?.pool && guestContext.pool.length > 0 ? guestContext.pool : DEMO_OPERATORS;
      const ssrList = pool.filter((o) => o.rarity === 'SSR');
      const srList = pool.filter((o) => o.rarity === 'SR');
      const rList = pool.filter((o) => o.rarity === 'R');
      const pickRandom = (arr: Operator[]) =>
        arr.length > 0 ? arr[Math.floor(Math.random() * arr.length)] : pool[0];

      // 追蹤目前持有與星數，確保同一次十連內重覆抽中都正確疊加！
      const ownedStars = new Map<string, number>();
      (guestContext?.inventory || DEMO_OPERATORS).forEach((op) => {
        ownedStars.set(op.cardId, op.duplicateCount || 0);
      });

      const pulled: Operator[] = [];
      let hasHighRarity = false;
      for (let i = 0; i < pullCount; i++) {
        const rand = Math.random() * 100;
        let base: Operator;
        if (rand < 5 && ssrList.length > 0) {
          base = pickRandom(ssrList);
          hasHighRarity = true;
        } else if (rand < 30 && srList.length > 0) {
          base = pickRandom(srList);
          hasHighRarity = true;
        } else if (pullCount === 10 && i === 9 && !hasHighRarity && (srList.length > 0 || ssrList.length > 0)) {
          base = pickRandom(srList.length > 0 ? srList : ssrList);
          hasHighRarity = true;
        } else {
          base = pickRandom(rList.length > 0 ? rList : pool);
        }

        const alreadyOwned = ownedStars.has(base.cardId);
        if (alreadyOwned) {
          const nextStars = (ownedStars.get(base.cardId) || 0) + 1;
          ownedStars.set(base.cardId, nextStars);
          pulled.push({ ...base, isNew: false, currentStars: nextStars, duplicateCount: nextStars });
        } else {
          ownedStars.set(base.cardId, 0);
          pulled.push({ ...base, isNew: true, currentStars: 0, duplicateCount: 0 });
        }
      }
      return { success: true, remainingCoins: undefined, pulledCards: pulled };
    }
    const res = await postGas<{
      success: boolean;
      message?: string;
      remainingCoins?: number;
      pulledCards?: Record<string, unknown>[];
    }>({
      action: 'recruitOperators',
      studentId,
      pullCount,
    });
    return {
      ...res,
      pulledCards: (res.pulledCards || []).map(normalizeOperator),
    };
  },

  async fetchUnlockedSectors(studentId: string, isGuest = false, levelGroupHint: LevelGroup = 'JS'): Promise<{
    success: boolean;
    levelGroup: LevelGroup;
    sectors: SectorInfo[];
    urgentSummary: { dueTotal: number; nemesisTotal: number; urgentCount: number };
  }> {
    if (isGuest) {
      const pack = getDemoPack(levelGroupHint);
      return {
        success: true,
        levelGroup: pack.levelGroup,
        sectors: pack.sectors,
        urgentSummary: { dueTotal: 2, nemesisTotal: 1, urgentCount: 2 },
      };
    }
    try {
      const res = await postGas<{
        success: boolean;
        levelGroup?: LevelGroup;
        sectors?: SectorInfo[];
        urgentSummary?: { dueTotal: number; nemesisTotal: number; urgentCount: number };
      }>({
        action: 'fetchUnlockedSectors',
        studentId,
      });
      if (res.success && Array.isArray(res.sectors)) {
        return {
          success: true,
          levelGroup: res.levelGroup || 'JS',
          sectors: res.sectors.length > 0 ? res.sectors : DEMO_SECTORS,
          urgentSummary: res.urgentSummary || { dueTotal: 0, nemesisTotal: 0, urgentCount: 0 },
        };
      }
    } catch {}
    return {
      success: true,
      levelGroup: 'JS',
      sectors: DEMO_SECTORS,
      urgentSummary: { dueTotal: 0, nemesisTotal: 0, urgentCount: 0 },
    };
  },

  async fetchMissionQuestions(params: {
    studentId: string;
    mode: SubjectMode;
    count: number;
    ignoreSRS?: boolean;
    moduleFilter?: string;
    isGuest?: boolean;
    levelGroup?: LevelGroup;
  }): Promise<{ success: boolean; allCleared?: boolean; levelGroup?: LevelGroup; missionData: QuestionItem[]; message?: string }> {
    const { studentId, mode, count, ignoreSRS = true, moduleFilter = '', isGuest = false, levelGroup = 'JS' } = params;
    if (isGuest) {
      const pack = getDemoPack(levelGroup);
      const demoPool = mode === 'vocab' ? pack.vocab : mode === 'grammar' ? pack.grammar : pack.listening;
      return {
        success: true,
        allCleared: false,
        levelGroup: pack.levelGroup,
        missionData: demoPool.slice(0, count).map((q) => ({ ...q, _mode: mode })),
      };
    }

    const pool = mode === 'vocab' ? 'Vocab_Pool' : mode === 'grammar' ? 'Grammar_Pool' : 'Listening_Pool';
    const missionType = mode === 'vocab' ? 'vocab_basic' : mode;
    const res = await postGas<{
      success: boolean;
      allCleared?: boolean;
      levelGroup?: LevelGroup;
      missionData?: QuestionItem[];
      message?: string;
    }>({
      action: 'fetchMissionData',
      studentId,
      pool,
      count,
      missionType,
      ignoreSRS,
      moduleFilter,
    });

    return {
      success: Boolean(res.success),
      allCleared: res.allCleared,
      levelGroup: res.levelGroup,
      message: res.message,
      missionData: (res.missionData || []).map((q) => ({ ...q, _mode: mode })),
    };
  },

  async submitMissionResults(params: {
    studentId: string;
    results: Array<{ qId: string; isCorrect: boolean; doubleScore?: boolean }>;
    missionType: string;
    resonance?: { coinMult?: number; expMult?: number; comboCap?: number; isDailyShift?: boolean };
    isGuest?: boolean;
  }) {
    if (params.isGuest) {
      const correct = params.results.filter((r) => r.isCorrect).length;
      return {
        success: true,
        alreadyCompletedDailyShift: false,
        earnedCoins: correct * 20,
        earnedExp: correct * 60,
        accuracy: Math.round((correct / Math.max(1, params.results.length)) * 100),
        maxCombo: correct,
        rankUp: false,
        updatedUser: undefined as Partial<UserData> | undefined,
      };
    }
    return postGas<{
      success: boolean;
      alreadyCompletedDailyShift?: boolean;
      earnedCoins?: number;
      earnedExp?: number;
      accuracy?: number;
      maxCombo?: number;
      rankUp?: boolean;
      newRankName?: string;
      updatedUser?: Partial<UserData>;
    }>({
      action: 'submitMissionResults',
      studentId: params.studentId,
      results: params.results,
      missionType: params.missionType,
      resonance: params.resonance || {},
    });
  },

  async fetchWeeklyBounty(studentId: string, isGuest = false, levelGroupHint: LevelGroup = 'JS'): Promise<{
    success: boolean;
    weekKey: string;
    levelGroup: LevelGroup;
    completedThisWeek: boolean;
    classCoop: ClassCoopInfo;
    bounty: WeeklyBountyData | null;
    message?: string;
  }> {
    if (isGuest) {
      const pack = getDemoPack(levelGroupHint);
      return {
        success: true,
        weekKey: pack.bounty.weekKey,
        levelGroup: pack.levelGroup,
        completedThisWeek: false,
        classCoop: {
          className: `DEMO-${pack.levelGroup}`,
          completedCount: 5,
          totalStudents: 8,
          targetCount: 6,
          progressPercent: 83,
          milestoneReached: false,
        },
        bounty: pack.bounty,
      };
    }
    try {
      const res = await postGas<{
        success: boolean;
        weekKey?: string;
        levelGroup?: LevelGroup;
        completedThisWeek?: boolean;
        classCoop?: ClassCoopInfo;
        bounty?: WeeklyBountyData | null;
        message?: string;
      }>({ action: 'fetchWeeklyBounty', studentId });
      return {
        success: Boolean(res.success),
        weekKey: res.weekKey || '2026-W50',
        levelGroup: res.levelGroup || 'JS',
        completedThisWeek: Boolean(res.completedThisWeek),
        classCoop: res.classCoop || {
          className: 'N.O.A.H.',
          completedCount: 0,
          totalStudents: 10,
          targetCount: 7,
          progressPercent: 0,
          milestoneReached: false,
        },
        bounty: res.bounty || null,
        message: res.message,
      };
    } catch {
      return {
        success: true,
        weekKey: 'DEMO-W01',
        levelGroup: 'JS',
        completedThisWeek: false,
        classCoop: { className: 'OFFLINE', completedCount: 4, totalStudents: 8, targetCount: 6, progressPercent: 67, milestoneReached: false },
        bounty: DEMO_WEEKLY_BOUNTY,
      };
    }
  },

  async submitWeeklyBounty(payload: {
    studentId: string;
    studentName: string;
    bountyId: string;
    score: number;
    totalTasks: number;
    shieldForgiven: number;
    baseRewardCoins: number;
    baseRewardExp: number;
    isGuest?: boolean;
  }) {
    if (payload.isGuest) {
      return {
        success: true,
        effectiveScore: Math.min(payload.totalTasks, payload.score + payload.shieldForgiven),
        totalTasks: payload.totalTasks,
        accuracy: Math.round((Math.min(payload.totalTasks, payload.score + payload.shieldForgiven) / Math.max(1, payload.totalTasks)) * 100),
        earnedCoins: payload.baseRewardCoins,
        earnedExp: payload.baseRewardExp,
      };
    }
    return postGas<{
      success: boolean;
      alreadyCompleted?: boolean;
      message?: string;
      effectiveScore?: number;
      totalTasks?: number;
      accuracy?: number;
      earnedCoins?: number;
      earnedExp?: number;
      totalCoins?: number;
      totalExp?: number;
      classCoop?: ClassCoopInfo;
    }>({
      action: 'submitWeeklyBounty',
      ...payload,
    });
  },

  async fetchPlayerProgress(studentId: string, isGuest = false): Promise<PlayerProgress | null> {
    if (isGuest) return null;
    try {
      const res = await postGas<{ success: boolean; progress?: PlayerProgress }>({
        action: 'fetchPlayerProgress',
        studentId,
      });
      return res.success && res.progress ? res.progress : null;
    } catch {
      return null;
    }
  },

  async savePlayerProgress(studentId: string, progress: PlayerProgress, bonusCoins = 0, isGuest = false) {
    if (isGuest) return { success: true };
    try {
      return await postGas<{ success: boolean; updatedCoins?: number | null }>({
        action: 'savePlayerProgress',
        studentId,
        progress,
        bonusCoins,
      });
    } catch {
      return { success: false };
    }
  },

  async claimDailySupply(studentId: string, isGuest = false) {
    if (isGuest) {
      const todayKey = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Hong_Kong',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      try {
        const storageKey = `noah3_daily_claimed_${studentId}`;
        if (localStorage.getItem(storageKey) === todayKey) {
          return { success: true, alreadyClaimed: true, streak: 1, reward: 0 };
        }
        localStorage.setItem(storageKey, todayKey);
      } catch {}
      return { success: true, alreadyClaimed: false, streak: 1, reward: undefined as number | undefined };
    }
    return postGas<{ success: boolean; alreadyClaimed?: boolean; streak?: number; reward?: number; coins?: number }>({
      action: 'claimDailySupply',
      studentId,
    });
  },

  async completeTutorialV3(studentId: string, isGuest = false) {
    if (isGuest) {
      return {
        success: true,
        alreadyCompleted: false,
        rewardCoins: 150,
        coins: undefined as number | undefined,
        message: '已完成 N.O.A.H. 3.0 互動導覽！',
      };
    }
    try {
      return await postGas<{
        success: boolean;
        alreadyCompleted?: boolean;
        rewardCoins?: number;
        coins?: number;
        message?: string;
      }>({
        action: 'completeTutorialV3',
        studentId,
      });
    } catch {
      return {
        success: false,
        alreadyCompleted: false,
        rewardCoins: 0,
        coins: undefined as number | undefined,
        message: '暫時未能同步教學狀態至伺服器',
      };
    }
  },

  async redeemShopItem(payload: {
    studentId: string;
    itemId: string;
    itemName: string;
    cost: number;
    isGuest?: boolean;
  }) {
    if (payload.isGuest) {
      return {
        success: true,
        code: `DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
        time: new Date().toLocaleString(),
        isVirtual: payload.itemId.startsWith('VIRT_') || payload.itemId === 'STREAK_FREEZE',
      };
    }
    return postGas<{
      success: boolean;
      message?: string;
      code?: string;
      time?: string;
      remainingCoins?: number;
      isVirtual?: boolean;
    }>({
      action: 'redeemShopItem',
      studentId: payload.studentId,
      itemId: payload.itemId,
      itemName: payload.itemName,
      cost: payload.cost,
    });
  },

  async redeemPromoCode(studentId: string, code: string, isGuest = false) {
    if (isGuest) {
      const clean = code.trim().toUpperCase();
      if (clean === 'NOAH2026' || clean === 'RESILIENT') {
        const usedKey = `noah3_promo_used_${studentId}`;
        try {
          const usedList: string[] = JSON.parse(localStorage.getItem(usedKey) || '[]');
          if (usedList.includes(clean)) {
            return { success: false, message: '你已領取過此密令的空投補給！' };
          }
          localStorage.setItem(usedKey, JSON.stringify([...usedList, clean]));
        } catch {}
        return { success: true, rewardCoins: 150, rewardTitle: '先鋒潛航官', description: '示範課堂空投補給' };
      }
      return { success: false, message: '示範模式請試輸入：NOAH2026 或 RESILIENT' };
    }
    return postGas<{
      success: boolean;
      message?: string;
      rewardCoins?: number;
      rewardTitle?: string;
      description?: string;
      remainingCoins?: number;
    }>({
      action: 'redeemPromoCode',
      studentId,
      code,
    });
  },

  async fetchLiveEvents(isGuest = false): Promise<LiveEventItem[]> {
    if (isGuest) {
      return [
        {
          eventId: 'EVT_LAUNCH',
          title: 'N.O.A.H. 2.0 啟航紀念',
          bannerText: '輸入課堂密令 NOAH2026 領取 150 信用點空投！',
          themeAccent: '#00e5ff',
          coinMultiplier: 1,
        },
      ];
    }
    try {
      const res = await postGas<{ success: boolean; events?: LiveEventItem[] }>({ action: 'fetchLiveEvents' });
      return res.events || [];
    } catch {
      return [];
    }
  },

  async fetchLeaderboard(studentId: string, isGuest = false): Promise<{ weekly: LeaderboardEntry[]; sameRank: LeaderboardEntry[]; userRankName: string }> {
    if (isGuest) {
      return {
        userRankName: '初階幹員',
        weekly: [
          { id: 'GUEST', name: '訪客艦長 (你)', totalExp: 3200, weeklyExp: 900, rankData: calculateRank(3200), equippedTitle: '死海先鋒官', pinnedMedals: ['first_shift'] },
          { id: 'S0001', name: 'Captain Aria', totalExp: 18200, weeklyExp: 1450, rankData: calculateRank(18200), equippedTitle: '藍圖審判官', pinnedMedals: ['strike_master', 'boss_hunter'] },
          { id: 'S0002', name: 'Captain Ethan', totalExp: 9400, weeklyExp: 1120, rankData: calculateRank(9400), equippedTitle: '首席特務偵探', pinnedMedals: ['bounty_detective'] },
        ],
        sameRank: [
          { id: 'GUEST', name: '訪客艦長 (你)', totalExp: 3200, weeklyExp: 900, rankData: calculateRank(3200), equippedTitle: '死海先鋒官', pinnedMedals: ['first_shift'] },
        ],
      };
    }
    return postGas<{ weekly: LeaderboardEntry[]; sameRank: LeaderboardEntry[]; userRankName: string }>({
      action: 'fetchLeaderboardData',
      studentId,
    });
  },

  async reportQuestionIssue(payload: {
    studentId: string;
    studentName: string;
    missionType: string;
    badgeType: string;
    questionId: string;
    questionText: string;
    targetAnswer: string;
    issueType: string;
    note: string;
    isGuest?: boolean;
  }) {
    if (payload.isGuest) return { success: true };
    return postGas<{ success: boolean }>({
      action: 'reportQuestionIssue',
      ...payload,
    });
  },

  async evaluateFreeCommand(payload: {
    studentId: string;
    scenario: string;
    targetKeywords: string[];
    studentCommand: string;
    levelGroup: LevelGroup;
    isGuest?: boolean;
  }) {
    if (payload.isGuest) {
      const low = payload.studentCommand.toLowerCase();
      const hit = payload.targetKeywords.some((k) => low.includes(k.toLowerCase()));
      const ok = hit || payload.studentCommand.trim().split(/\s+/).length >= 3;
      return {
        success: true,
        score: ok ? 88 : 55,
        passed: ok,
        correctedSentence: payload.studentCommand,
        feedbackZh: ok ? '完美！英文指令清晰果斷，幹員已立即按你的命令突擊！' : '建議包含指定核心生字並組成完整英文句子！',
        operatorReaction: ok ? 'Copy that, Captain! Executing your command now!' : 'Captain, please repeat the target keyword clearly!',
      };
    }
    return postGas<{
      success: boolean;
      score?: number;
      passed?: boolean;
      correctedSentence?: string;
      feedbackZh?: string;
      operatorReaction?: string;
      message?: string;
    }>({
      action: 'evaluateFreeCommand',
      ...payload,
    });
  },

  async fetchExamPrepVault(studentId: string, isGuest = false, levelGroupHint: LevelGroup = 'JS') {
    if (isGuest) {
      const pack = getDemoPack(levelGroupHint);
      return {
        success: true,
        levelGroup: pack.levelGroup,
        vocabCards: pack.vocab.map((q) => ({
          id: q.Question_ID,
          theme: q.Theme || 'Space_Exploration',
          module: q.Modules || '',
          word: q.Vocabulary || '',
          pos: q.POS || '',
          root: q.Root || '',
          meaning: q.Meaning || '',
          example: q.Example || '',
          collocation: q.Collocation || '',
          imageUrl: q.ImageUrl || '',
          isNemesis: Boolean(q._isNemesis),
        })),
        grammarNotes: pack.grammar.map((q) => ({
          id: q.Question_ID,
          theme: q.Theme || 'Space_Exploration',
          topic: q.Topic || '',
          type: q.Type || '',
          question: q.Question || '',
          answer: q.Answer || '',
          explanation: q.Explanation || '',
          isNemesis: false,
        })),
      };
    }
    return postGas<{
      success: boolean;
      levelGroup?: LevelGroup;
      vocabCards?: Array<{
        id: string; theme: string; module: string; word: string; pos: string;
        root: string; meaning: string; example: string; collocation: string; imageUrl: string; isNemesis: boolean;
      }>;
      grammarNotes?: Array<{
        id: string; theme: string; topic: string; type: string;
        question: string; answer: string; explanation: string; isNemesis: boolean;
      }>;
    }>({
      action: 'fetchExamPrepVault',
      studentId,
    });
  },

  /* ============================================================================
   * 🎮 3.0 全新四大實景玩法關卡即時 API（支援雙向兼容 + 無縫本地退回）
   * ========================================================================== */
  async fetchRadioEpisode(
    studentId: string,
    moduleFilter = '',
    isGuest = false,
    levelGroupHint: LevelGroup = 'JS'
  ): Promise<{ source: string; episode: RadioOpEpisode }> {
    const fallback = getFullModePack(levelGroupHint).radio;
    if (isGuest || !studentId) return { source: 'LocalPack', episode: fallback };
    try {
      const res = await postGas<{
        success: boolean;
        source?: string;
        episode?: RadioOpEpisode;
      }>({
        action: 'fetchRadioEpisode',
        studentId,
        moduleFilter,
      });
      if (
        res.success &&
        res.episode &&
        Array.isArray(res.episode.wordCards) &&
        res.episode.wordCards.length > 0 &&
        Array.isArray(res.episode.crises) &&
        res.episode.crises.length > 0
      ) {
        return { source: res.source || 'Radio_Ops', episode: res.episode };
      }
    } catch {}
    return { source: 'LocalFallback', episode: fallback };
  },

  async fetchGateEpisode(
    studentId: string,
    moduleFilter = '',
    isGuest = false,
    levelGroupHint: LevelGroup = 'JS'
  ): Promise<{ source: string; episode: GateEpisode }> {
    const fallback = getFullModePack(levelGroupHint).gate;
    if (isGuest || !studentId) return { source: 'LocalPack', episode: fallback };
    try {
      const res = await postGas<{
        success: boolean;
        episode?: GateEpisode;
      }>({
        action: 'fetchGateEpisode',
        studentId,
        moduleFilter,
      });
      if (res.success && res.episode && Array.isArray(res.episode.visitors) && res.episode.visitors.length > 0) {
        return {
          source: 'Gate_Reports',
          episode: {
            ...fallback,
            ...res.episode,
            bossLayers:
              Array.isArray(res.episode.bossLayers) && res.episode.bossLayers.length > 0
                ? res.episode.bossLayers
                : fallback.bossLayers,
          },
        };
      }
    } catch {}
    return { source: 'LocalFallback', episode: fallback };
  },

  async fetchLoungeEpisode(
    studentId: string,
    moduleFilter = '',
    isGuest = false,
    levelGroupHint: LevelGroup = 'JS'
  ): Promise<{ source: string; episode: LoungeEpisode }> {
    const fallback = getFullModePack(levelGroupHint).lounge;
    if (isGuest || !studentId) return { source: 'LocalPack', episode: fallback };
    try {
      const res = await postGas<{
        success: boolean;
        episode?: Omit<LoungeEpisode, 'ingredients'> & { ingredients?: LoungeEpisode['ingredients'] };
      }>({
        action: 'fetchLoungeEpisode',
        studentId,
        moduleFilter,
      });
      if (res.success && res.episode && Array.isArray(res.episode.customers) && res.episode.customers.length > 0) {
        return {
          source: 'Lounge_Orders',
          episode: {
            ...fallback,
            ...res.episode,
            // 永遠保留 3 張手繪原畫瓶與工業模組 UI
            ingredients: fallback.ingredients,
            bossVipOrders:
              Array.isArray(res.episode.bossVipOrders) && res.episode.bossVipOrders.length > 0
                ? res.episode.bossVipOrders
                : fallback.bossVipOrders,
          },
        };
      }
    } catch {}
    return { source: 'LocalFallback', episode: fallback };
  },

  async fetchWeeklyCase(
    studentId: string,
    isGuest = false,
    levelGroupHint: LevelGroup = 'JS'
  ): Promise<{
    success: boolean;
    weekKey: string;
    levelGroup: LevelGroup;
    completedThisWeek: boolean;
    classCoop: ClassCoopInfo;
    detectiveCase: DetectiveCaseEpisode;
    source: string;
  }> {
    const fallbackCase = getFullModePack(levelGroupHint).detectiveCase;
    const defaultCoop: ClassCoopInfo = {
      className: isGuest ? `DEMO-${levelGroupHint}` : 'N.O.A.H.',
      completedCount: isGuest ? 5 : 0,
      totalStudents: 8,
      targetCount: 6,
      progressPercent: isGuest ? 83 : 0,
      milestoneReached: false,
    };
    if (isGuest || !studentId) {
      let doneLocally = false;
      try {
        doneLocally = localStorage.getItem(`noah3_weekly_done_${studentId}_${fallbackCase.weekKey}`) === 'true';
      } catch {}
      return {
        success: true,
        weekKey: fallbackCase.weekKey,
        levelGroup: levelGroupHint,
        completedThisWeek: doneLocally,
        classCoop: defaultCoop,
        detectiveCase: fallbackCase,
        source: 'LocalPack',
      };
    }
    try {
      const res = await postGas<{
        success: boolean;
        weekKey?: string;
        levelGroup?: LevelGroup;
        completedThisWeek?: boolean;
        classCoop?: ClassCoopInfo;
        detectiveCase?: DetectiveCaseEpisode | null;
      }>({
        action: 'fetchWeeklyCase',
        studentId,
      });
      if (res.success) {
        const hasRemoteCase = Boolean(
          res.detectiveCase &&
            Array.isArray(res.detectiveCase.hotspots) &&
            res.detectiveCase.hotspots.length > 0
        );
        return {
          success: true,
          weekKey: res.weekKey || fallbackCase.weekKey,
          levelGroup: res.levelGroup || levelGroupHint,
          completedThisWeek: Boolean(res.completedThisWeek),
          classCoop: res.classCoop || defaultCoop,
          detectiveCase: hasRemoteCase ? (res.detectiveCase as DetectiveCaseEpisode) : fallbackCase,
          source: hasRemoteCase ? 'Weekly_Cases' : 'LocalFallback',
        };
      }
    } catch {}
    // 後端未更新前自動降級回 fetchWeeklyBounty 讀取全班進度
    const legacy = await this.fetchWeeklyBounty(studentId, false, levelGroupHint);
    return {
      success: true,
      weekKey: legacy.weekKey || fallbackCase.weekKey,
      levelGroup: legacy.levelGroup || levelGroupHint,
      completedThisWeek: legacy.completedThisWeek,
      classCoop: legacy.classCoop || defaultCoop,
      detectiveCase: fallbackCase,
      source: 'LegacyBountyMeta',
    };
  },

  /* ============================================================================
   * ⚓ N.O.A.H. 導師中央管理台 (Teacher Central Command Console) APIs
   * ========================================================================== */
  async adminVerifyPin(adminPin: string) {
    return postGas<{ success: boolean; message?: string }>({
      action: 'adminVerifyPin',
      adminPin,
    });
  },

  async adminGetOverview(adminPin: string) {
    return postGas<{ success: boolean; message?: string } & Partial<AdminOverviewData>>({
      action: 'adminGetOverview',
      adminPin,
    });
  },

  async adminUpdateClassModules(adminPin: string, className: string, modules: string[]) {
    return postGas<{ success: boolean; message?: string; className?: string; modules?: string[] }>({
      action: 'adminUpdateClassModules',
      adminPin,
      className,
      modules,
    });
  },

  async adminExtractMaterialV3(
    adminPin: string,
    payload: {
      levelGroup: LevelGroup;
      rawMaterialText?: string;
      fileBase64?: string;
      fileMimeType?: string;
    }
  ) {
    return postGas<{
      success: boolean;
      message?: string;
      theme?: string;
      vocabList?: string[];
      vocabString?: string;
      grammarTopic?: string;
      summaryZh?: string;
    }>({
      action: 'adminExtractMaterialV3',
      adminPin,
      ...payload,
    });
  },

  async adminGenerateUnitV3(
    adminPin: string,
    payload: {
      levelGroup: LevelGroup;
      theme: string;
      vocabString: string;
      grammarTopic: string;
      rawMaterialText: string;
      fileBase64?: string;
      fileMimeType?: string;
      genRadio: boolean;
      genGate: boolean;
      genLounge: boolean;
      genCase: boolean;
      targetClasses: string[];
    }
  ) {
    return postGas<{
      success: boolean;
      message?: string;
      unitTag?: string;
      createdSummary?: string[];
    }>({
      action: 'adminGenerateUnitV3',
      adminPin,
      ...payload,
    });
  },

  async adminMigrateGrammarV3(adminPin: string, moduleTag = '') {
    return postGas<{
      success: boolean;
      message?: string;
      count?: number;
      moduleTag?: string;
      remainingCount?: number;
      alreadyMigrated?: boolean;
      allMigrated?: boolean;
    }>({
      action: 'adminMigrateGrammarV3',
      adminPin,
      moduleTag,
    });
  },

  async adminDedupeGateReports(adminPin: string) {
    return postGas<{
      success: boolean;
      message?: string;
      removedCount?: number;
    }>({
      action: 'adminDedupeGateReports',
      adminPin,
    });
  },

  async adminAuditListeningAudio(adminPin: string, includeLegacy = false): Promise<ListeningAudioAuditResult> {
    return postGas<ListeningAudioAuditResult>({
      action: 'adminAuditListeningAudio',
      adminPin,
      includeLegacy,
    });
  },

  async adminBackfillListeningAudio(
    adminPin: string,
    sheetName: 'ALL' | AudioAuditSheetName = 'ALL',
    maxCount = 5
  ) {
    return postGas<{
      success: boolean;
      processed?: number;
      failed?: number;
      remaining?: number;
      logs?: string[];
      message?: string;
    }>({
      action: 'adminBackfillListeningAudio',
      adminPin,
      sheetName,
      maxCount,
    });
  },

  async adminAuditDemoAudio(adminPin: string): Promise<DemoAudioAuditResult> {
    return postGas<DemoAudioAuditResult>({
      action: 'adminAuditDemoAudio',
      adminPin,
    });
  },

  async adminGenerateDemoAudio(
    adminPin: string,
    scope: 'ALL' | 'SP' | 'JS' | 'HS' | 'SYS' = 'ALL',
    maxCount = 5
  ) {
    return postGas<{
      success: boolean;
      processed?: number;
      failed?: number;
      remaining?: number;
      logs?: string[];
      message?: string;
    }>({
      action: 'adminGenerateDemoAudio',
      adminPin,
      scope,
      maxCount,
    });
  },

  async adminMigrateListeningV3(adminPin: string, moduleTag = '') {
    return postGas<{
      success: boolean;
      message?: string;
      count?: number;
      audioOk?: number;
      moduleTag?: string;
      remainingCount?: number;
      alreadyMigrated?: boolean;
      allMigrated?: boolean;
    }>({
      action: 'adminMigrateListeningV3',
      adminPin,
      moduleTag,
    });
  },

  async adminMarkVoucherUsed(adminPin: string, rowIndex: number) {
    return postGas<{ success: boolean; message?: string }>({
      action: 'adminMarkVoucherUsed',
      adminPin,
      rowIndex,
    });
  },

  async adminResolveReport(adminPin: string, rowIndex: number) {
    return postGas<{ success: boolean; message?: string }>({
      action: 'adminResolveReport',
      adminPin,
      rowIndex,
    });
  },

  async adminAdjustCoins(adminPin: string, studentId: string, deltaCoins: number) {
    return postGas<{ success: boolean; message?: string; newCoins?: number }>({
      action: 'adminAdjustCoins',
      adminPin,
      studentId,
      deltaCoins,
    });
  },

  async adminCreatePromoCode(adminPin: string, code: string, rewardCoins: number, note: string) {
    return postGas<{ success: boolean; message?: string; code?: string }>({
      action: 'adminCreatePromoCode',
      adminPin,
      code,
      rewardCoins,
      note,
    });
  },

  /* ============================================================================
   * 🔔 PWA 每晚雙副官自動推送 (Web Push) APIs
   * ========================================================================== */
  async getPushConfig() {
    try {
      return await postGas<{ success: boolean; enabled?: boolean; vapidPublicKey?: string }>({
        action: 'getPushConfig',
      });
    } catch {
      return { success: false, enabled: false, vapidPublicKey: '' };
    }
  },

  async savePushSubscription(payload: {
    studentId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    deviceInfo: string;
  }) {
    return postGas<{ success: boolean; message?: string }>({
      action: 'savePushSubscription',
      ...payload,
    });
  },

  async removePushSubscription(studentId: string, endpoint = '') {
    return postGas<{ success: boolean; message?: string }>({
      action: 'removePushSubscription',
      studentId,
      endpoint,
    });
  },

  async sendTestPush(studentId: string) {
    return postGas<{ success: boolean; sentCount?: number; message?: string }>({
      action: 'sendTestPush',
      studentId,
    });
  },

  async adminSendPushReminder(adminPin: string, classFilter = 'ALL', urgent = false) {
    return postGas<{ success: boolean; sentCount?: number; total?: number; message?: string }>({
      action: 'adminSendPushReminder',
      adminPin,
      classFilter,
      urgent,
    });
  },
};
