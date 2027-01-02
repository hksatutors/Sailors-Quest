import { create } from 'zustand';
import { apiClient } from '../api/client';
import { audioEngine } from '../audio/audioEngine';
import { markDailyCheckInSeen } from '../components/DailyCheckInModal';
import { markUpdateNoticeSeen } from '../components/UpdateNoticeModal';
import { ACHIEVEMENTS_CATALOG, ENEMY_COMPENDIUM, NAVIGATORS } from '../config/assets';
import { DEMO_OPERATORS, getDemoPack } from '../config/demoData';
import { pickStarterSquadFromPool } from '../config/operatorSkills';
import {
  generateSectorRunMap,
  getInitialHullHp,
  pickRandomRelics,
  type EventOutcome,
  type RelicId,
  type RogueliteMapNode,
  type TacticalRelic,
} from '../config/roguelite';
import type {
  CombatStance,
  LevelGroup,
  LiveEventItem,
  MoodOption,
  Operator,
  PlayerProgress,
  SectorInfo,
  ShopVoucher,
  SkinSlot,
  SquadPresets,
  SubjectMode,
  UserData,
} from '../types/game';

export type ActiveView =
  | 'login'
  | 'onboarding'
  | 'lobby'
  | 'starmap'
  | 'command_desk'
  | 'weekly_bounty'
  | 'operators'
  | 'gacha'
  | 'archive'
  | 'achievements'
  | 'shop'
  | 'leaderboard'
  | 'admin';

export interface RogueliteRunState {
  sectorId: string;
  nodes: RogueliteMapNode[];
  currentNodeId: string | null;
  currentLayer: number; // -1 = 未起航, 0..3
  hullHp: number;
  maxHullHp: number;
  shields: number;
  bankCoins: number;
  multiplier: number;
  relics: RelicId[];
  pendingRelicChoices: TacticalRelic[] | null;
  forceNextElite: boolean;
  guardLocked: boolean;
  nextTimePenalty: number;
  usedEventIds: string[];
  runStatus: 'active' | 'extracted' | 'failed' | 'victory';
}

export interface ActiveMissionLaunch {
  mode: SubjectMode;
  sector?: SectorInfo;
  nodeId?: string;
  isBossNode?: boolean;
  isEliteNode?: boolean;
  isUrgentNemesis?: boolean;
  moduleFilter?: string;
  storyIntro?: string;
  coinBonusMult?: number;
  expBonusMult?: number;
  chainCount?: number;
  startWithShield?: boolean;
  startWithExtraSp?: number;
  fromRogueliteRun?: boolean;
  isDailyShift?: boolean;
}

function getHkDateKey(offsetDays = 0): string {
  const dt = new Date(Date.now() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
  } catch {
    return dt.toISOString().slice(0, 10);
  }
}

function defaultProgress(studentId: string): PlayerProgress {
  const monthKey = getHkDateKey(0).slice(0, 7);
  return {
    studentId,
    featuredOperatorId: '',
    featuredSkinId: 'DEFAULT',
    equippedTitle: '候補潛航員',
    pinnedMedals: [],
    sectorProgress: {},
    operatorTrust: {},
    compendium: { defeatedEnemies: {}, firstKillsClaimed: [] },
    achievements: { unlockedIds: [], stats: {} },
    attendance: { dates: [], streak: 0, freezeMonth: monthKey, freezeRemaining: 1 },
  };
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function resetGuestDemoStorage() {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.includes('GUEST_DEMO') || k.startsWith('noah3_tut_'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export type GuidedTourPhase = 'none' | 'gacha_prompt' | 'gacha_pull' | 'lobby_tour';

interface GameStoreState {
  view: ActiveView;
  user: UserData | null;
  levelGroup: LevelGroup;
  allOperators: Operator[];
  inventory: Operator[];
  squadPresets: SquadPresets;
  sectors: SectorInfo[];
  urgentSummary: { dueTotal: number; nemesisTotal: number; urgentCount: number };
  progress: PlayerProgress;
  liveEvents: LiveEventItem[];
  vouchers: ShopVoucher[];

  rememberedStance: CombatStance;
  silentCommuteMode: boolean;
  navigatorId: 'lyra' | 'kael';
  overclockChipReady: boolean;
  pendingLobbyTour: boolean;
  guidedTourPhase: GuidedTourPhase;
  pendingClaimCode: string | null;

  activeRun: RogueliteRunState | null;
  activeLaunch: ActiveMissionLaunch | null;
  toast: { text: string; isError?: boolean } | null;

  // Actions
  setView: (view: ActiveView) => void;
  setDemoLevelGroup: (lvl: LevelGroup) => void;
  setGuidedTourPhase: (phase: GuidedTourPhase) => void;
  setPendingClaimCode: (code: string | null) => void;
  consumePendingClaimCode: () => Promise<void>;
  startLobbyTour: () => void;
  dismissLobbyTour: () => void;
  showToast: (text: string, isError?: boolean) => void;
  clearToast: () => void;
  setRememberedStance: (stance: CombatStance) => void;
  toggleSilentCommuteMode: () => void;
  toggleNavigator: () => void;

  loginWithCredentials: (id: string, pin: string, mood: MoodOption) => Promise<boolean>;
  enterGuestDemo: (mood: MoodOption, previewLevel?: LevelGroup) => Promise<void>;
  completeOnboardingV3: () => Promise<void>;
  logout: () => void;

  refreshAllData: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  applyServerUserSnapshot: (snapshot?: Partial<UserData> | null) => void;
  launchMission: (launch: ActiveMissionLaunch) => void;

  // Roguelite Run Actions
  startSectorRun: (sectorId: string) => void;
  applyRunEventOutcome: (nodeId: string, eventId: string, outcome: EventOutcome) => void;
  buySupplyAction: (nodeId: string, kind: 'heal' | 'shield' | 'relic') => boolean;
  completeRunCombatNode: (nodeId: string, opts: { earnedCoins: number; remainingHp: number; isBoss: boolean; isElite: boolean }) => void;
  pickRunRelic: (relicId: RelicId) => void;
  extractRunAndCashOut: () => number;
  resetActiveRun: () => void;

  updateCoinsAndExp: (deltaCoins: number, deltaExp: number) => void;
  setCoinsExact: (coins: number) => void;
  applyPulledOperators: (cards: Operator[]) => void;
  updateSquadPresets: (presets: SquadPresets) => Promise<void>;
  setFeaturedOperator: (cardId: string, skinSlot?: SkinSlot) => void;
  recordEnemyKill: (enemyId: string) => { isFirstKill: boolean; reward: number };
  recordMissionCompletion: (opts: {
    sectorId?: string;
    nodeId?: string;
    accuracy: number;
    isBoss?: boolean;
    nemesisCleared?: number;
    freeCommandPassed?: boolean;
    bountyCleared?: boolean;
  }) => string[];
  markDailyAttendance: () => void;
  equipTitleAndMedals: (title: string, pinnedMedals: string[]) => void;
  addVoucher: (v: ShopVoucher) => void;
  grantStreakFreeze: (count?: number) => void;
  grantOverclockChip: () => void;
  consumeOverclockChip: () => boolean;
  unlockFeaturedNextSkin: () => boolean;
  syncProgressToBackend: (bonusCoins?: number) => Promise<void>;
}

function advanceNodeFog(nodes: RogueliteMapNode[], clearedId: string, revealAll = false): RogueliteMapNode[] {
  const clearedNode = nodes.find((n) => n.id === clearedId);
  const nextSet = new Set(clearedNode?.nextIds || []);
  return nodes.map((n) => ({
    ...n,
    cleared: n.id === clearedId ? true : n.cleared,
    revealed: revealAll || n.revealed || nextSet.has(n.id),
  }));
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  view: 'login',
  user: null,
  levelGroup: 'JS',
  allOperators: [],
  inventory: [],
  squadPresets: { activeIndex: 1, preset1: [], preset2: [], preset3: [] },
  sectors: [],
  urgentSummary: { dueTotal: 0, nemesisTotal: 0, urgentCount: 0 },
  progress: defaultProgress(''),
  liveEvents: [],
  vouchers: [],

  rememberedStance: loadLocal<CombatStance>('noah2_stance', 'normal'),
  silentCommuteMode: loadLocal<boolean>('noah2_silent', false),
  navigatorId: loadLocal<'lyra' | 'kael'>('noah2_nav', 'lyra'),
  overclockChipReady: false,
  pendingLobbyTour: false,
  guidedTourPhase: 'none',
  pendingClaimCode: (() => {
    try {
      const saved = sessionStorage.getItem('noah3_pending_claim');
      return saved ? saved.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  })(),

  activeRun: null,
  activeLaunch: null,
  toast: null,

  setView: (view) => set({ view }),
  setGuidedTourPhase: (phase) =>
    set({
      guidedTourPhase: phase,
      pendingLobbyTour: phase === 'gacha_prompt' || phase === 'lobby_tour',
    }),
  setPendingClaimCode: (code) => {
    const clean = code ? code.trim().toUpperCase() : null;
    try {
      if (clean) sessionStorage.setItem('noah3_pending_claim', clean);
      else sessionStorage.removeItem('noah3_pending_claim');
    } catch {}
    set({ pendingClaimCode: clean });
  },
  consumePendingClaimCode: async () => {
    const code = get().pendingClaimCode;
    const u = get().user;
    if (!code || !u) return;
    get().setPendingClaimCode(null);
    try {
      const res = await apiClient.redeemPromoCode(u.studentId, code, Boolean(u.isGuest));
      if (res.success) {
        if (typeof res.remainingCoins === 'number') {
          get().setCoinsExact(res.remainingCoins);
        } else if (res.rewardCoins) {
          get().updateCoinsAndExp(res.rewardCoins, 0);
        }
        audioEngine.playSfx('clear');
        const bonusNote = res.rewardTitle ? ` ＋ 稱號「${res.rewardTitle}」` : '';
        get().showToast(`🎁 課堂空投密令【${code}】已自動入帳！+${res.rewardCoins || 0} CR${bonusNote}`);
      } else {
        get().showToast(`⚠️ 課堂空投【${code}】：${res.message || '密令無效或已經領取'}`, true);
      }
    } catch {
      get().showToast(`⚠️ 領取空投密令【${code}】時連線逾時，可於艦橋「空投密令」重試`, true);
    }
  },
  startLobbyTour: () => set({ guidedTourPhase: 'lobby_tour', pendingLobbyTour: true }),
  dismissLobbyTour: () => set({ guidedTourPhase: 'none', pendingLobbyTour: false }),

  setDemoLevelGroup: (lvl) => {
    const pack = getDemoPack(lvl);
    const isGuest = Boolean(get().user?.isGuest);
    set({
      levelGroup: lvl,
      ...(isGuest ? { sectors: pack.sectors, activeRun: null } : {}),
    });
    get().showToast(
      lvl === 'SP'
        ? '🌞 已切換【高小 _SP 體驗】（溫暖明亮配色・40s 充裕限時・P4-P6 題庫）'
        : lvl === 'JS'
        ? '⚡ 已切換【初中 _JS 體驗】（終末地科幻風・28s 戰術節奏・S1-S3 題庫）'
        : '🔥 已切換【高中 _HS 體驗】（高壓 DSE 實戰・20s 緊湊節奏・S4-S6 題庫）'
    );
  },

  showToast: (text, isError = false) => {
    set({ toast: { text, isError } });
    setTimeout(() => {
      if (get().toast?.text === text) set({ toast: null });
    }, 3800);
  },

  clearToast: () => set({ toast: null }),

  setRememberedStance: (stance) => {
    saveLocal('noah2_stance', stance);
    set({ rememberedStance: stance });
  },

  toggleSilentCommuteMode: () => {
    const next = !get().silentCommuteMode;
    saveLocal('noah2_silent', next);
    audioEngine.setSilentCommuteMode(next);
    set({ silentCommuteMode: next });
    get().showToast(next ? '🔇 已切換「暫無耳機／搭車靜音模式」（將優先推薦生字與文法節點）' : '🎧 已恢復標準有聲模式');
  },

  toggleNavigator: () => {
    const next = get().navigatorId === 'lyra' ? 'kael' : 'lyra';
    saveLocal('noah2_nav', next);
    set({ navigatorId: next });
    audioEngine.playNavigatorClip(next, undefined, Boolean(get().user?.isGuest));
    get().showToast(`已切換副官導航員：${NAVIGATORS[next].nameZh}`);
  },

  loginWithCredentials: async (id, pin, mood) => {
    const res = await apiClient.loginUser(id, pin, mood);
    if (!res.success || !res.data) {
      audioEngine.playSfx('login_fail');
      get().showToast(res.message || '❌ 幹員編號或密鑰錯誤', true);
      return false;
    }
    audioEngine.playSfx('login_success');
    saveLocal('noah2_saved_cred', { id, pin });
    const userData: UserData = { ...res.data, mood, isGuest: false };
    const localProgress = loadLocal<PlayerProgress>(`noah2_prog_${userData.studentId}`, defaultProgress(userData.studentId));
    const localVouchers = loadLocal<ShopVoucher[]>(`noah2_vouchers_${userData.studentId}`, []);

    set({
      user: userData,
      progress: localProgress,
      vouchers: localVouchers,
      activeRun: null,
      overclockChipReady: loadLocal<boolean>(`noah2_overclock_${userData.studentId}`, false),
    });

    await get().refreshAllData();
    // 凡於 User_DB 尚未完成 3.0 完整教學（Tutorial_V3_Done !== TRUE）的新舊玩家，一律自動進入 3.0 導覽！
    const needsTutorialV3 = !userData.tutorialCompleted;
    set({ view: needsTutorialV3 ? 'onboarding' : 'lobby' });
    // 若由教學軟件（cm.saec-sos.com）帶 ?claim=CODE 跳轉登入，立即自動發放課堂空投！
    if (get().pendingClaimCode) {
      void get().consumePendingClaimCode();
    }
    return true;
  },

  enterGuestDemo: async (mood, previewLevel = 'JS') => {
    audioEngine.playSfx('login_success');
    // 每次進入訪客試玩一律完全重置所有 GUEST_DEMO 本機紀錄（不影響正式學生帳號），確保每位新體驗者由頭完整體驗！
    resetGuestDemoStorage();

    const starterInv = DEMO_OPERATORS.map((o) => ({ ...o }));
    const starterSquad: SquadPresets = {
      activeIndex: 1,
      preset1: starterInv.slice(0, 5).map((o) => o.cardId),
      preset2: [],
      preset3: [],
    };
    const guestUser: UserData = {
      studentId: 'GUEST_DEMO',
      name: '見習艦長 (試玩)',
      class: `DEMO-${previewLevel}`,
      coins: 1200,
      totalExp: 2600,
      weeklyExp: 650,
      totalQuestions: 12,
      weeklyQuestions: 12,
      totalMissions: 1,
      weeklyMissions: 1,
      mood,
      tutorialCompleted: false,
      isGuest: true,
    };
    const guestProg: PlayerProgress = {
      ...defaultProgress('GUEST_DEMO'),
      featuredOperatorId: starterInv[0]?.cardId || '',
      equippedTitle: '見習潛航艦長',
    };
    const pack = getDemoPack(previewLevel);
    set({
      user: guestUser,
      levelGroup: previewLevel,
      allOperators: starterInv,
      inventory: starterInv,
      squadPresets: starterSquad,
      sectors: pack.sectors,
      urgentSummary: { dueTotal: 2, nemesisTotal: 1, urgentCount: 2 },
      progress: guestProg,
      activeRun: null,
      activeLaunch: null,
      overclockChipReady: false,
      pendingLobbyTour: false,
      guidedTourPhase: 'none',
      vouchers: [],
      view: 'onboarding',
    });
    const events = await apiClient.fetchLiveEvents(true);
    set({ liveEvents: events });
    if (get().pendingClaimCode) {
      void get().consumePendingClaimCode();
    }
    // 背景同步唯讀真實 Operator_Pool（Characters/Operators/），讓訪客抽卡亦使用真正幹員來源！
    apiClient.fetchOperatorPool(false).then((livePool) => {
      if (get().user?.studentId !== 'GUEST_DEMO') return;
      if (livePool.length > 0 && livePool[0].cardId !== 'DEMO_SSR_01') {
        const curInv = get().inventory;
        const onlyLegacyDemo = curInv.every((o) => o.cardId.startsWith('DEMO_'));
        if (onlyLegacyDemo) {
          const starter = pickStarterSquadFromPool(livePool);
          saveLocal('noah3_guest_inv_GUEST_DEMO', starter);
          const nextSquad: SquadPresets = {
            activeIndex: 1,
            preset1: starter.map((o) => o.cardId),
            preset2: [],
            preset3: [],
          };
          saveLocal('noah3_guest_squad_GUEST_DEMO', nextSquad);
          const nextProg = {
            ...get().progress,
            featuredOperatorId: starter[0]?.cardId || get().progress.featuredOperatorId,
          };
          saveLocal('noah2_prog_GUEST_DEMO', nextProg);
          set({
            allOperators: livePool,
            inventory: starter,
            squadPresets: nextSquad,
            progress: nextProg,
          });
        } else {
          set({ allOperators: livePool });
        }
      }
    }).catch(() => {});
  },

  completeOnboardingV3: async () => {
    const u = get().user;
    if (!u) return;
    const wasAlreadyDone = Boolean(u.tutorialCompleted);
    saveLocal(`noah3_tutorial_done_${u.studentId}`, true);
    // 剛完成 3.0 導覽即標記本次唔自動彈更新公告與每日簽到，避免打斷「強制首抽 ➔ 艦橋導覽 ➔ 首戰出擊」完整教學流程！
    markUpdateNoticeSeen(u.studentId);
    markDailyCheckInSeen(u.studentId);

    if (u.isGuest) {
      const reward = wasAlreadyDone ? 0 : 150;
      const nextCoins = u.coins + reward;
      const nextPhase: GuidedTourPhase = wasAlreadyDone
        ? 'none'
        : nextCoins >= 100
        ? 'gacha_prompt'
        : 'lobby_tour';
      set({
        user: {
          ...u,
          tutorialCompleted: true,
          coins: nextCoins,
        },
        guidedTourPhase: nextPhase,
        pendingLobbyTour: nextPhase !== 'none',
        view: 'lobby',
      });
      get().showToast(
        reward > 0
          ? '🎉 完成實戰演練！獲贈 +150 CR，先跟我去招募你嘅第一位新幹員！'
          : '⚓ 重溫導覽完成，歡迎返回艦橋！'
      );
      return;
    }

    const res = await apiClient.completeTutorialV3(u.studentId, false);
    const nextCoins =
      res.coins !== undefined
        ? res.coins
        : u.coins + (!wasAlreadyDone && res.rewardCoins ? res.rewardCoins : 0);
    const nextPhase: GuidedTourPhase = wasAlreadyDone
      ? 'none'
      : nextCoins >= 100
      ? 'gacha_prompt'
      : 'lobby_tour';

    set({
      user: {
        ...u,
        tutorialCompleted: true,
        coins: nextCoins,
      },
      guidedTourPhase: nextPhase,
      pendingLobbyTour: nextPhase !== 'none',
      view: 'lobby',
    });

    if (res.success && !res.alreadyCompleted && (res.rewardCoins || 0) > 0) {
      get().showToast(`🎉 已記錄完成導覽！獲得 +${res.rewardCoins} CR，先體驗你嘅第一次幹員招募！`);
    } else if (res.alreadyCompleted || wasAlreadyDone) {
      get().showToast('⚓ 重溫導覽完成，歡迎返回艦橋！');
    } else {
      get().showToast('⚓ 歡迎正式進駐 N.O.A.H. 3.0 艦橋！');
    }
  },

  logout: () => {
    audioEngine.stopVoice();
    if (get().user?.isGuest) {
      resetGuestDemoStorage();
    }
    set({
      user: null,
      view: 'login',
      activeLaunch: null,
      activeRun: null,
      pendingLobbyTour: false,
      guidedTourPhase: 'none',
    });
  },

  applyServerUserSnapshot: (snapshot) => {
    const u = get().user;
    if (!u || !snapshot || u.isGuest) return;
    set({
      user: {
        ...u,
        name: snapshot.name ?? u.name,
        class: snapshot.class ?? u.class,
        coins: typeof snapshot.coins === 'number' ? snapshot.coins : u.coins,
        totalExp: typeof snapshot.totalExp === 'number' ? snapshot.totalExp : u.totalExp,
        weeklyExp: typeof snapshot.weeklyExp === 'number' ? snapshot.weeklyExp : u.weeklyExp,
        totalQuestions: typeof snapshot.totalQuestions === 'number' ? snapshot.totalQuestions : u.totalQuestions,
        weeklyQuestions: typeof snapshot.weeklyQuestions === 'number' ? snapshot.weeklyQuestions : u.weeklyQuestions,
        totalMissions: typeof snapshot.totalMissions === 'number' ? snapshot.totalMissions : u.totalMissions,
        weeklyMissions: typeof snapshot.weeklyMissions === 'number' ? snapshot.weeklyMissions : u.weeklyMissions,
        tutorialCompleted:
          typeof snapshot.tutorialCompleted === 'boolean' ? snapshot.tutorialCompleted : u.tutorialCompleted,
        dailyShiftDate: snapshot.dailyShiftDate ?? u.dailyShiftDate,
        dailyShiftDoneToday:
          typeof snapshot.dailyShiftDoneToday === 'boolean' ? snapshot.dailyShiftDoneToday : u.dailyShiftDoneToday,
      },
    });
  },

  refreshUserProfile: async () => {
    const user = get().user;
    if (!user || user.isGuest) return;
    const res = await apiClient.fetchPlayerProfile(user.studentId, false);
    if (res.success && res.data) {
      get().applyServerUserSnapshot(res.data);
    }
  },

  refreshAllData: async () => {
    const user = get().user;
    if (!user) return;
    const isGuest = Boolean(user.isGuest);
    const [pool, squadRes, sectorRes, remoteProg, events, profileRes] = await Promise.all([
      apiClient.fetchOperatorPool(isGuest),
      apiClient.fetchSquadAndInventory(user.studentId, isGuest),
      apiClient.fetchUnlockedSectors(user.studentId, isGuest),
      apiClient.fetchPlayerProgress(user.studentId, isGuest),
      apiClient.fetchLiveEvents(isGuest),
      apiClient.fetchPlayerProfile(user.studentId, isGuest),
    ]);

    if (profileRes?.success && profileRes.data) {
      get().applyServerUserSnapshot(profileRes.data);
    }

    const mergedProg = remoteProg || get().progress;
    if (!mergedProg.featuredOperatorId && squadRes.inventory.length > 0) {
      mergedProg.featuredOperatorId = squadRes.inventory[0].cardId;
    }
    saveLocal(`noah2_prog_${user.studentId}`, mergedProg);

    set({
      allOperators: pool,
      inventory: squadRes.inventory,
      squadPresets: squadRes.squadPresets,
      sectors: sectorRes.sectors,
      levelGroup: sectorRes.levelGroup,
      urgentSummary: sectorRes.urgentSummary,
      progress: mergedProg,
      liveEvents: events,
    });
  },

  launchMission: (launch) => {
    let nextLaunch = launch;
    if (get().overclockChipReady) {
      get().consumeOverclockChip();
      nextLaunch = {
        ...launch,
        startWithExtraSp: (launch.startWithExtraSp || 0) + 2,
      };
      get().showToast('⚡ 開局全隊滿載晶片啟動：全體幹員開局 +2 SP！');
    }
    set({ activeLaunch: nextLaunch, view: 'command_desk' });
  },

  // === Roguelite Run Engine ===
  startSectorRun: (sectorId) => {
    const { levelGroup, silentCommuteMode } = get();
    const maxHp = getInitialHullHp(levelGroup);
    set({
      activeRun: {
        sectorId,
        nodes: generateSectorRunMap(silentCommuteMode),
        currentNodeId: null,
        currentLayer: -1,
        hullHp: maxHp,
        maxHullHp: maxHp,
        shields: levelGroup === 'SP' ? 1 : 0,
        bankCoins: 20, // 初始遠征備用金，方便在補給/事件交易
        multiplier: 1.0,
        relics: [],
        pendingRelicChoices: null,
        forceNextElite: false,
        guardLocked: false,
        nextTimePenalty: 0,
        usedEventIds: [],
        runStatus: 'active',
      },
    });
  },

  applyRunEventOutcome: (nodeId, eventId, outcome) => {
    const run = get().activeRun;
    if (!run) return;
    const node = run.nodes.find((n) => n.id === nodeId);
    const nextHp = Math.max(1, Math.min(run.maxHullHp, run.hullHp + (outcome.hpDelta || 0)));
    const nextShields = Math.max(0, run.shields + (outcome.shieldDelta || 0));
    const nextBank = Math.max(0, run.bankCoins + (outcome.bankCoinsDelta || 0));
    const nextMult = Math.max(0.8, Number((run.multiplier + (outcome.multDelta || 0)).toFixed(2)));
    const nextRelics =
      outcome.grantRelicId && !run.relics.includes(outcome.grantRelicId)
        ? [...run.relics, outcome.grantRelicId]
        : run.relics;
    const revealAll = Boolean(outcome.revealAllFog || nextRelics.includes('sonar_lens'));

    set({
      activeRun: {
        ...run,
        nodes: advanceNodeFog(run.nodes, nodeId, revealAll),
        currentNodeId: nodeId,
        currentLayer: node ? node.layer : run.currentLayer,
        hullHp: nextHp,
        shields: nextShields,
        bankCoins: nextBank,
        multiplier: nextMult,
        relics: nextRelics,
        forceNextElite: run.forceNextElite || Boolean(outcome.forceNextElite),
        guardLocked: run.guardLocked || Boolean(outcome.lockGuardStance),
        nextTimePenalty: run.nextTimePenalty + (outcome.nextTimePenalty || 0),
        usedEventIds: [...run.usedEventIds, eventId],
      },
    });
  },

  buySupplyAction: (nodeId, kind) => {
    const run = get().activeRun;
    if (!run) return false;
    const cost = kind === 'heal' ? 30 : kind === 'shield' ? 25 : 45;
    if (run.bankCoins < cost) {
      get().showToast(`⚠️ 本局遠征幣不足（需要 ${cost} 幣）！`, true);
      return false;
    }
    const node = run.nodes.find((n) => n.id === nodeId);
    const nextRelics = [...run.relics];
    let pending: TacticalRelic[] | null = run.pendingRelicChoices;
    if (kind === 'relic') {
      pending = pickRandomRelics(run.relics, 3);
    }

    set({
      activeRun: {
        ...run,
        nodes: advanceNodeFog(run.nodes, nodeId, nextRelics.includes('sonar_lens')),
        currentNodeId: nodeId,
        currentLayer: node ? node.layer : run.currentLayer,
        bankCoins: run.bankCoins - cost,
        hullHp: kind === 'heal' ? Math.min(run.maxHullHp, run.hullHp + 1) : run.hullHp,
        shields: kind === 'shield' ? run.shields + 2 : run.shields,
        pendingRelicChoices: pending,
      },
    });
    return true;
  },

  completeRunCombatNode: (nodeId, { earnedCoins, remainingHp, isBoss, isElite }) => {
    const run = get().activeRun;
    if (!run) return;
    const node = run.nodes.find((n) => n.id === nodeId);
    const isFailed = remainingHp <= 0;

    if (isFailed) {
      // 教育遊戲底線：即使耐久歸零，依然保留 50%（SP 70%）遠征戰利品！
      const keepRatio = get().levelGroup === 'SP' ? 0.7 : 0.5;
      const rescued = Math.round((run.bankCoins + earnedCoins) * keepRatio);
      if (rescued > 0) get().updateCoinsAndExp(rescued, 0);
      set({
        activeRun: {
          ...run,
          hullHp: 0,
          bankCoins: rescued,
          runStatus: 'failed',
        },
      });
      return;
    }

    const multBump = isBoss ? 0.4 : isElite ? 0.35 : 0.25;
    const nextMult = Number((run.multiplier + multBump).toFixed(2));
    const prismMult = run.relics.includes('urc_prism') ? 1.25 : 1.0;
    const nextBank = run.bankCoins + Math.round(earnedCoins * prismMult);

    if (isBoss) {
      const finalBonus = Math.round(nextBank * nextMult);
      get().updateCoinsAndExp(finalBonus, 0);
      set({
        activeRun: {
          ...run,
          nodes: advanceNodeFog(run.nodes, nodeId, true),
          currentNodeId: nodeId,
          currentLayer: 3,
          hullHp: remainingHp,
          bankCoins: finalBonus,
          multiplier: nextMult,
          forceNextElite: false,
          nextTimePenalty: 0,
          runStatus: 'victory',
        },
      });
      return;
    }

    set({
      activeRun: {
        ...run,
        nodes: advanceNodeFog(run.nodes, nodeId, run.relics.includes('sonar_lens')),
        currentNodeId: nodeId,
        currentLayer: node ? node.layer : run.currentLayer,
        hullHp: remainingHp,
        bankCoins: nextBank,
        multiplier: nextMult,
        forceNextElite: false,
        nextTimePenalty: 0,
        pendingRelicChoices: pickRandomRelics(run.relics, 3),
      },
    });
  },

  pickRunRelic: (relicId) => {
    const run = get().activeRun;
    if (!run) return;
    const nextRelics = run.relics.includes(relicId) ? run.relics : [...run.relics, relicId];
    const revealAll = nextRelics.includes('sonar_lens');
    set({
      activeRun: {
        ...run,
        relics: nextRelics,
        nodes: revealAll ? run.nodes.map((n) => ({ ...n, revealed: true })) : run.nodes,
        pendingRelicChoices: null,
      },
    });
  },

  extractRunAndCashOut: () => {
    const run = get().activeRun;
    if (!run) return 0;
    const prismMult = run.relics.includes('urc_prism') ? 1.25 : 1.0;
    const payout = Math.round(run.bankCoins * run.multiplier * prismMult);
    if (payout > 0) get().updateCoinsAndExp(payout, 0);
    set({
      activeRun: {
        ...run,
        bankCoins: payout,
        runStatus: 'extracted',
      },
    });
    return payout;
  },

  resetActiveRun: () => set({ activeRun: null }),

  updateCoinsAndExp: (deltaCoins, deltaExp) => {
    const u = get().user;
    if (!u) return;
    const nextUser = {
      ...u,
      coins: Math.max(0, (u.coins || 0) + deltaCoins),
      totalExp: Math.max(0, (u.totalExp || 0) + deltaExp),
      weeklyExp: Math.max(0, (u.weeklyExp || 0) + deltaExp),
    };
    set({ user: nextUser });
    if (u.isGuest) {
      saveLocal('noah3_guest_stats_GUEST_DEMO', {
        coins: nextUser.coins,
        totalExp: nextUser.totalExp,
        weeklyExp: nextUser.weeklyExp,
      });
    }
  },

  setCoinsExact: (coins) => {
    const u = get().user;
    if (!u) return;
    const nextUser = { ...u, coins: Math.max(0, coins) };
    set({ user: nextUser });
    if (u.isGuest) {
      saveLocal('noah3_guest_stats_GUEST_DEMO', {
        coins: nextUser.coins,
        totalExp: nextUser.totalExp,
        weeklyExp: nextUser.weeklyExp,
      });
    }
  },

  applyPulledOperators: (cards) => {
    const u = get().user;
    const map = new Map<string, Operator>();
    get().inventory.forEach((op) => map.set(op.cardId, { ...op }));
    cards.forEach((card) => {
      const existing = map.get(card.cardId);
      if (existing) {
        const nextDup =
          card.currentStars !== undefined
            ? Math.max((existing.duplicateCount || 0) + 1, card.currentStars)
            : (existing.duplicateCount || 0) + 1;
        map.set(card.cardId, { ...existing, duplicateCount: nextDup, currentStars: nextDup });
      } else {
        map.set(card.cardId, {
          ...card,
          duplicateCount: card.currentStars || 0,
          currentStars: card.currentStars || 0,
          equippedSkin: card.equippedSkin || 'DEFAULT',
          skinsUnlocked: card.skinsUnlocked || ['DEFAULT'],
        });
      }
    });
    const nextInv = Array.from(map.values());
    set({ inventory: nextInv });
    if (u?.isGuest) {
      saveLocal('noah3_guest_inv_GUEST_DEMO', nextInv);
    }
  },

  updateSquadPresets: async (presets) => {
    const u = get().user;
    set({ squadPresets: presets });
    if (u?.isGuest) {
      saveLocal('noah3_guest_squad_GUEST_DEMO', presets);
    }
    if (u) await apiClient.saveSquadPresets(u.studentId, presets, Boolean(u.isGuest));
  },

  setFeaturedOperator: (cardId, skinSlot = 'DEFAULT') => {
    const prog = { ...get().progress, featuredOperatorId: cardId, featuredSkinId: skinSlot };
    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    get().syncProgressToBackend();
  },

  recordEnemyKill: (enemyId) => {
    const prog = structuredClone(get().progress);
    const prevCount = prog.compendium.defeatedEnemies[enemyId] || 0;
    prog.compendium.defeatedEnemies[enemyId] = prevCount + 1;
    let isFirstKill = false;
    let reward = 0;
    if (!prog.compendium.firstKillsClaimed.includes(enemyId)) {
      prog.compendium.firstKillsClaimed.push(enemyId);
      isFirstKill = true;
      const def = ENEMY_COMPENDIUM.find((e) => e.id === enemyId);
      reward = def?.firstKillReward || 30;
    }
    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    if (reward > 0) {
      get().updateCoinsAndExp(reward, 0);
      get().syncProgressToBackend(reward);
    }
    return { isFirstKill, reward };
  },

  markDailyAttendance: () => {
    const today = getHkDateKey(0);
    const prog = structuredClone(get().progress);
    if (!prog.attendance.dates.includes(today)) {
      prog.attendance.dates.push(today);
      const yesterday = getHkDateKey(-1);
      const twoDaysAgo = getHkDateKey(-2);
      if (prog.attendance.dates.includes(yesterday)) {
        prog.attendance.streak = (prog.attendance.streak || 0) + 1;
      } else if (prog.attendance.dates.includes(twoDaysAgo) && prog.attendance.freezeRemaining > 0) {
        prog.attendance.freezeRemaining -= 1;
        prog.attendance.streak = (prog.attendance.streak || 0) + 1;
        get().showToast('🛡️ 斷簽保護罩已自動生效！連勝紀錄成功保留！');
      } else {
        prog.attendance.streak = 1;
      }
      set({ progress: prog });
      if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    }
  },

  recordMissionCompletion: ({ sectorId, nodeId, accuracy, isBoss, nemesisCleared = 0, freeCommandPassed = false, bountyCleared = false }) => {
    get().markDailyAttendance();
    const prog = structuredClone(get().progress);
    const launchForDaily = get().activeLaunch;
    const todayKey = getHkDateKey(0);
    if (launchForDaily?.isDailyShift) {
      prog.attendance.dailyShiftDate = todayKey;
      const curUser = get().user;
      if (curUser) {
        set({
          user: {
            ...curUser,
            dailyShiftDate: todayKey,
            dailyShiftDoneToday: true,
          },
        });
      }
    }
    const stats = prog.achievements.stats;
    stats.totalShifts = (stats.totalShifts || 0) + 1;
    if (accuracy >= 100) stats.perfectStrikes = (stats.perfectStrikes || 0) + 1;
    if (isBoss) stats.bossesDefeated = (stats.bossesDefeated || 0) + 1;
    if (nemesisCleared > 0) stats.nemesisDefeated = (stats.nemesisDefeated || 0) + nemesisCleared;
    if (freeCommandPassed) stats.freeCommandsPassed = (stats.freeCommandsPassed || 0) + 1;
    if (bountyCleared) stats.bountiesCleared = (stats.bountiesCleared || 0) + 1;

    if (sectorId && nodeId) {
      const cur = prog.sectorProgress[sectorId] || { stars: 0, clearedNodes: [], branchPath: [], purification: 0 };
      if (!cur.clearedNodes.includes(nodeId)) cur.clearedNodes.push(nodeId);
      const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      cur.stars = Math.max(cur.stars, earnedStars);
      cur.purification = Math.min(100, Math.round((cur.clearedNodes.length / 4) * 100));
      prog.sectorProgress[sectorId] = cur;
    }

    const presets = get().squadPresets;
    const activeIds =
      presets.activeIndex === 2 ? presets.preset2 : presets.activeIndex === 3 ? presets.preset3 : presets.preset1;
    let unlockedSkinNow = false;
    activeIds.forEach((cid) => {
      const t = prog.operatorTrust[cid] || { xp: 0, level: 1, unlockedSkins: ['DEFAULT'], equippedSkin: 'DEFAULT' };
      t.xp += 35;
      t.level = Math.min(10, 1 + Math.floor(t.xp / 100));
      if (t.level >= 3 && !t.unlockedSkins.includes('SKIN1')) {
        t.unlockedSkins.push('SKIN1');
        unlockedSkinNow = true;
      }
      if (t.level >= 6 && !t.unlockedSkins.includes('SKIN2')) {
        t.unlockedSkins.push('SKIN2');
        unlockedSkinNow = true;
      }
      if (t.level >= 9 && !t.unlockedSkins.includes('SKIN3')) {
        t.unlockedSkins.push('SKIN3');
        unlockedSkinNow = true;
      }
      prog.operatorTrust[cid] = t;
    });

    const newlyUnlocked: string[] = [];
    let achievementBonusCoins = 0;
    const checkUnlock = (id: string, cond: boolean) => {
      if (cond && !prog.achievements.unlockedIds.includes(id)) {
        prog.achievements.unlockedIds.push(id);
        newlyUnlocked.push(id);
        const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
        if (def) achievementBonusCoins += def.rewardCoins;
      }
    };

    checkUnlock('first_shift', (stats.totalShifts || 0) >= 1);
    checkUnlock('streak_7', (prog.attendance.streak || 0) >= 7);
    checkUnlock('strike_master', (stats.perfectStrikes || 0) >= 1);
    checkUnlock('nemesis_slayer', (stats.nemesisDefeated || 0) >= 1);
    checkUnlock('boss_hunter', (stats.bossesDefeated || 0) >= 1);
    checkUnlock('compendium_5', Object.keys(prog.compendium.defeatedEnemies).length >= 5);
    checkUnlock('bounty_detective', (stats.bountiesCleared || 0) >= 1);
    checkUnlock('free_commander', (stats.freeCommandsPassed || 0) >= 1);
    checkUnlock('bond_skin', unlockedSkinNow || Object.values(prog.operatorTrust).some((t) => t.level >= 3));

    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    if (achievementBonusCoins > 0) get().updateCoinsAndExp(achievementBonusCoins, 0);
    get().syncProgressToBackend(achievementBonusCoins);
    return newlyUnlocked;
  },

  equipTitleAndMedals: (title, pinnedMedals) => {
    const prog = { ...get().progress, equippedTitle: title, pinnedMedals: pinnedMedals.slice(0, 3) };
    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    get().syncProgressToBackend();
  },

  addVoucher: (v) => {
    const next = [v, ...get().vouchers];
    set({ vouchers: next });
    if (get().user) saveLocal(`noah2_vouchers_${get().user!.studentId}`, next);
  },

  grantStreakFreeze: (count = 1) => {
    const prog = structuredClone(get().progress);
    prog.attendance.freezeRemaining = (prog.attendance.freezeRemaining || 0) + count;
    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    get().syncProgressToBackend();
  },

  grantOverclockChip: () => {
    set({ overclockChipReady: true });
    if (get().user) saveLocal(`noah2_overclock_${get().user!.studentId}`, true);
  },

  consumeOverclockChip: () => {
    if (!get().overclockChipReady) return false;
    set({ overclockChipReady: false });
    if (get().user) saveLocal(`noah2_overclock_${get().user!.studentId}`, false);
    return true;
  },

  unlockFeaturedNextSkin: () => {
    const prog = structuredClone(get().progress);
    const cid = prog.featuredOperatorId || get().inventory[0]?.cardId;
    if (!cid) return false;
    const t = prog.operatorTrust[cid] || { xp: 0, level: 1, unlockedSkins: ['DEFAULT'], equippedSkin: 'DEFAULT' };
    const order: SkinSlot[] = ['SKIN1', 'SKIN2', 'SKIN3'];
    const nextSlot = order.find((s) => !t.unlockedSkins.includes(s));
    if (!nextSlot) return false;
    t.unlockedSkins.push(nextSlot);
    t.equippedSkin = nextSlot;
    prog.operatorTrust[cid] = t;
    prog.featuredSkinId = nextSlot;
    set({ progress: prog });
    if (get().user) saveLocal(`noah2_prog_${get().user!.studentId}`, prog);
    get().syncProgressToBackend();
    return true;
  },

  syncProgressToBackend: async (bonusCoins = 0) => {
    const u = get().user;
    if (!u || u.isGuest) return;
    await apiClient.savePlayerProgress(u.studentId, get().progress, bonusCoins, false);
  },
}));
