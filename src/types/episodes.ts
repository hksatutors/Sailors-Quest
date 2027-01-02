import type { LevelGroup } from './game';

/* ============================================================================
 * 📡 方向 C（生字）：前線無線電即時求生指揮 + Boss《三線急電劫持》
 * ========================================================================== */
export interface RadioWordCard {
  id: string;
  word: string;
  pos: string;
  meaningZh: string;
  rootHint?: string;
  tag: 'ATTACK' | 'SHIELD' | 'SIGNAL' | 'RESCUE';
  audioUrl?: string;
}

export interface RadioCrisisCall {
  id: string;
  channel: 'CH-01 ALPHA' | 'CH-02 BRAVO' | 'CH-03 GAMMA';
  operatorIndex: number; // 0..3 from squad/demo operators
  urgencyLabel: string;
  incomingLineEn: string; // 用 [___] 標示需要空投生字指令的語境缺口
  incomingLineZh: string;
  audioUrl?: string;
  correctWord: string;
  successReplyEn: string;
  successReplyZh: string;
  wrongConsequenceEn: string;
  wrongHintZh: string;
}

export interface RadioOpEpisode {
  id: string;
  levelGroup: LevelGroup;
  titleZh: string;
  titleEn: string;
  briefingZh: string;
  wordCards: RadioWordCard[];
  crises: RadioCrisisCall[];
  bossCalls: RadioCrisisCall[]; // 3 頻道同步求救 Boss 戰
  bossFinalKeywords: [string, string];
}

/* ============================================================================
 * 🏛️ 方向 E（文法）：N.O.A.H. 歸艦閘口審查局・捉假幹員 + Boss《真假對質》
 * ========================================================================== */
export interface GateVisitorCase {
  id: string;
  agentCode: string;
  agentNameZh: string;
  agentNameEn: string;
  factionLabel: string;
  portraitUrl: string;
  disguiseMonsterUrl: string; // 若為假幹員，揭穿後碎裂變出的病毒怪圖
  isImpostor: boolean;
  missionSummaryZh: string;
  missionSummaryEn?: string;
  reportSentence: string; // 完整歸艦報告句（無中括號）
  flawType?: 'EXTRA_WORD' | 'WRONG_TENSE' | 'WRONG_PHRASE';
  flawWord?: string; // 假幹員報告內露出馬腳的破綻詞
  fixSuggestion?: string; // 正確文法寫法
  explanationZh: string; // 1 句直白核心文法講解
  agentLineEn: string;
  caughtReactionEn: string; // 揭穿時的驚慌台詞
  approvedReactionEn: string; // 放行時的回應台詞
  audioUrl?: string;
}

export interface GateEpisode {
  id: string;
  levelGroup: LevelGroup;
  shiftCode: string;
  briefingZh: string;
  visitors: GateVisitorCase[]; // 4 位訪客（真假混雜！）
  bossDoppelgangerName: string;
  bossPortraitUrl: string;
  bossMonsterUrl: string;
  bossLayers: GateVisitorCase[]; // 3 份高階偽造戰報逐層剝皮
}

/* ============================================================================
 * 💾 方向 F（聆聽）：深夜神經調配室 / 方舟能量吧 + Boss《午夜神秘 VIP》
 * ========================================================================== */
export interface LoungeIngredient {
  id: string;
  slot: 'BASE' | 'EFFECT' | 'MODIFIER';
  labelEn: string;
  labelZh: string;
  icon: string;
  colorHex: string;
  imageUrl?: string;
}

export interface LoungeCustomerOrder {
  id: string;
  customerNameZh: string;
  customerNameEn: string;
  portraitUrl: string;
  isBossVip?: boolean;
  orderTag: string; // 例如 "SELF-CORRECTION TRAP" / "TONE INFERENCE" / "MULTI-DETAIL"
  dialogue: Array<{ role: 'Male' | 'Female'; text_en: string; text_zh: string }>;
  audioUrl?: string;
  requiredBase: string;
  requiredEffect: string;
  requiredModifier: string;
  clueHighlightEn: string; // 關鍵破案原句
  clueExplainZh: string;
  happyReplyEn: string;
  happyStoryZh: string; // 調啱後解鎖的方舟小八卦／溫馨故事
  failReplyEn: string;
}

export interface LoungeEpisode {
  id: string;
  levelGroup: LevelGroup;
  nightTitleZh: string;
  ingredients: LoungeIngredient[];
  customers: LoungeCustomerOrder[];
  bossVipOrders: LoungeCustomerOrder[]; // 3 杯遞進特調
}

/* ============================================================================
 * 📜 方向 A（每週班別挑戰）：《N.O.A.H. 檔案重案組》互動偵探微懸案
 * ========================================================================== */
export interface CrimeHotspot {
  id: string;
  x: number; // %
  y: number; // %
  objectNameZh: string;
  objectNameEn?: string;
  vocabWord: string;
  pos: string;
  meaningZh: string;
  audioUrl?: string;
  clueNoteZh: string;
  clueNoteEn?: string;
}

export interface BlackBoxRepairSlot {
  id: string;
  kind: 'EXTRA_WORD' | 'FILL_EVIDENCE';
  sentence: string; // EXTRA_WORD 為完整句；FILL_EVIDENCE 含 [___]
  answer: string;
  options?: string[];
  hintZh: string;
  explanationZh: string;
}

export interface SuspectTestimonyLine {
  id: string;
  speaker: string;
  textEn: string;
  textZh: string;
  audioUrl?: string;
  isContradiction?: boolean;
  requiredEvidenceWord?: string;
  objectionBreakZh?: string;
}

export interface DetectiveCaseEpisode {
  caseId: string;
  weekKey: string;
  levelGroup: LevelGroup;
  titleZh: string;
  titleEn: string;
  briefingZh: string;
  sceneImageUrl: string;
  suspectNameZh: string;
  suspectPortraitUrl: string;
  culpritMonsterUrl: string;
  hotspots: CrimeHotspot[]; // Act 1: 點擊案發現場收集生字證物
  repairs: BlackBoxRepairSlot[]; // Act 2: 修復黑盒報告（紅筆劃贅字 + 證物填詞）
  testimony: SuspectTestimonyLine[]; // Act 3: 審訊錄音＋拍案 OBJECTION!
  testimonyAudioUrl?: string;
  closingReportZh: string;
  rewardCoins: number;
  rewardExp: number;
}
