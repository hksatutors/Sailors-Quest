import type { LevelGroup, SubjectMode } from '../types/game';

export type RelicId =
  | 'super_battery'
  | 'crimson_pen'
  | 'retro_head'
  | 'berserker_chip'
  | 'time_anchor'
  | 'urc_prism'
  | 'aegis_plating'
  | 'sonar_lens';

export interface TacticalRelic {
  id: RelicId;
  icon: string;
  name: string;
  rarity: 'COMMON' | 'RARE' | 'CURSED';
  desc: string;
  riskNote?: string;
}

export const TACTICAL_RELICS: TacticalRelic[] = [
  {
    id: 'super_battery',
    icon: '🔋',
    name: '超導電池',
    rarity: 'RARE',
    desc: '每答對 2 題，隨機 1 名出戰幹員 SP 直接回滿！',
  },
  {
    id: 'crimson_pen',
    icon: '✂️',
    name: '司書紅筆・過載版',
    rarity: 'CURSED',
    desc: '進入作戰自動排除 1 個錯誤干擾項。',
    riskNote: '雙刃劍：每題作答限時 -4 秒',
  },
  {
    id: 'retro_head',
    icon: '📻',
    name: '降噪古董磁頭',
    rarity: 'COMMON',
    desc: '聆聽與復古檔案每答對 1 題額外 +10 信用點，並延長 4 秒思考時間。',
  },
  {
    id: 'berserker_chip',
    icon: '💥',
    name: '狂戰士超頻晶片',
    rarity: 'CURSED',
    desc: '每題答對額外 +18 信用點並觸發暴擊傷害。',
    riskNote: '雙刃劍：答錯改扣 2 格耐久，且無法使用穩守章',
  },
  {
    id: 'time_anchor',
    icon: '⏳',
    name: '時間錨定儀',
    rarity: 'RARE',
    desc: '本局首次答錯或超時時自動「時光倒流」，免扣耐久免費重答一次！',
  },
  {
    id: 'urc_prism',
    icon: '💎',
    name: 'URC 資源稜鏡',
    rarity: 'COMMON',
    desc: '本局所有作戰與撤離結算信用點額外 +25%。',
  },
  {
    id: 'aegis_plating',
    icon: '🛡️',
    name: '普羅米修斯備用甲',
    rarity: 'COMMON',
    desc: '每場作戰開局自動獲得 1 層重工護盾。',
  },
  {
    id: 'sonar_lens',
    icon: '📡',
    name: '深海聲納透鏡',
    rarity: 'RARE',
    desc: '驅散整張星圖戰爭迷霧，並於答題黃金窗口內額外 +10 信用點。',
  },
];

export type RogueliteNodeType = 'combat' | 'elite' | 'event' | 'supply' | 'boss';

export interface RogueliteMapNode {
  id: string;
  layer: 0 | 1 | 2 | 3; // 0=淺海, 1=中層, 2=深層, 3=領主核心
  x: number; // % 座標
  y: number; // % 座標
  type: RogueliteNodeType;
  mode: SubjectMode;
  label: string;
  code: string;
  nextIds: string[];
  cleared: boolean;
  revealed: boolean;
}

export interface EventOutcome {
  hpDelta?: number;
  shieldDelta?: number;
  bankCoinsDelta?: number;
  multDelta?: number;
  grantRelicId?: RelicId;
  revealAllFog?: boolean;
  forceNextElite?: boolean;
  lockGuardStance?: boolean;
  nextTimePenalty?: number;
  summaryText: string;
  isRiskyResult?: boolean;
}

export interface RogueliteRandomEvent {
  id: string;
  code: string;
  title: string;
  speaker: 'lyra' | 'kael';
  story: string;
  // 若有 gambleQuestion，點選風險項會即場出 1 條英文快問快答決定成敗！
  gamble?: {
    question: string;
    options: string[];
    answer: string;
    winOutcome: EventOutcome;
    loseOutcome: EventOutcome;
  };
  choiceA: {
    label: string;
    tag: string;
    riskText: string;
    rewardText: string;
    isGamble?: boolean;
    resolve: () => EventOutcome;
  };
  choiceB: {
    label: string;
    tag: string;
    riskText: string;
    rewardText: string;
    isGamble?: boolean;
    resolve: () => EventOutcome;
  };
}

// 🎲 完整 10 種有風險、有博弈、緊扣世界觀嘅「不期而遇」隨機事件！
export const ROGUELITE_EVENTS: RogueliteRandomEvent[] = [
  {
    id: 'overclock_reactor',
    code: 'EVT-01 // OVERCLOCK',
    title: '過載反應爐',
    speaker: 'kael',
    story: '前方漂浮著一座半毀的普羅米修斯反應爐，強行抽取核心能源會灼傷艦體外殼，但能大幅拉升本局遠征賞金倍率。',
    choiceA: {
      label: '⚡ 強行超頻抽取能源',
      tag: 'HIGH RISK',
      riskText: '艦體耐久 -1',
      rewardText: '倍率 +0.4x ＋ 獲得【💥 狂戰士晶片】',
      resolve: () => ({
        hpDelta: -1,
        multDelta: 0.4,
        grantRelicId: 'berserker_chip',
        summaryText: '反應爐超頻成功！外殼受損 -1 耐久，但倍率飆升 +0.4x 並裝備了狂戰士晶片！',
        isRiskyResult: true,
      }),
    },
    choiceB: {
      label: '🧭 安全繞道回收殘片',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '遠征戰利品 +20 幣',
      resolve: () => ({
        bankCoinsDelta: 20,
        summaryText: '小隊穩妥繞過過載區域，順手回收了 +20 信用點數據殘片。',
      }),
    },
  },
  {
    id: 'cipher_gamble',
    code: 'EVT-02 // CIPHER BOX',
    title: '加密黑盒快答賭局',
    speaker: 'lyra',
    story: '攔截到一個巴別塔高危自毀黑盒！只要 1 次答中核心英文詞彙就能奪走巨額寶藏，答錯則會觸發電磁反衝！',
    gamble: {
      question: 'Choose the closest synonym for "resilient" (堅韌能迅速恢復的):',
      options: ['tough and adaptable', 'extremely fragile', 'completely silent', 'easily confused'],
      answer: 'tough and adaptable',
      winOutcome: {
        bankCoinsDelta: 100,
        grantRelicId: 'urc_prism',
        summaryText: '💥 破解成功！奪得 +100 遠征信用點與【💎 URC 資源稜鏡】！',
      },
      loseOutcome: {
        hpDelta: -1,
        shieldDelta: -2,
        summaryText: '⚠️ 黑盒自毀反衝！護盾受損且艦體耐久 -1！',
        isRiskyResult: true,
      },
    },
    choiceA: {
      label: '🎲 接受英文密鑰賭局',
      tag: 'GAMBLE',
      riskText: '答錯扣 1 耐久並清空護盾',
      rewardText: '答啱 +100 幣 ＋ 隨機遺物',
      isGamble: true,
      resolve: () => ({ summaryText: '' }),
    },
    choiceB: {
      label: '🛡️ 放棄開啟，保持警戒',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '護盾 +1',
      resolve: () => ({
        shieldDelta: 1,
        summaryText: '凱爾點頭認可你的謹慎，小隊順勢重整裝甲獲得 +1 護盾。',
      }),
    },
  },
  {
    id: 'damaged_drone',
    code: 'EVT-03 // RECON DRONE',
    title: '破損的友軍偵察機',
    speaker: 'lyra',
    story: '深海暗流中卡著一架失聯的 N.O.A.H. 偵察無人機。花點信用點修好它能掃描整片迷霧，或者直接拆解它的零件……',
    choiceA: {
      label: '🔧 支付 30 遠征幣修復它',
      tag: 'INVEST',
      riskText: '扣除 30 遠征幣',
      rewardText: '全圖迷霧驅散 ＋ 獲得【📡 聲納透鏡】',
      resolve: () => ({
        bankCoinsDelta: -30,
        revealAllFog: true,
        grantRelicId: 'sonar_lens',
        summaryText: '偵察機重新升空！整張星圖戰爭迷霧完全散開，並裝備了深海聲納透鏡！',
      }),
    },
    choiceB: {
      label: '🔩 強行拆解值錢零件',
      tag: 'GREED',
      riskText: '觸發警報：下場強制升級為精英高壓戰',
      rewardText: '立刻獲得 +55 遠征幣',
      resolve: () => ({
        bankCoinsDelta: 55,
        forceNextElite: true,
        summaryText: '拆下 +55 幣零件，但黑匣警報已驚動附近敵軍——下一戰將遭遇精英壓迫！',
        isRiskyResult: true,
      }),
    },
  },
  {
    id: 'scribes_vault',
    code: 'EVT-04 // FORBIDDEN ARCHIVE',
    title: '司書禁書交易',
    speaker: 'kael',
    story: '一位蒙面的司書檔案官願意借出禁忌超頻插件，條件是本局封印你的防守姿態——你敢純進攻到底嗎？',
    choiceA: {
      label: '📜 簽署禁書契約',
      tag: 'TRADE-OFF',
      riskText: '本局無法使用「穩守授權章」',
      rewardText: '獲得【🔋 超導電池】（每對 2 題滿 SP）',
      resolve: () => ({
        lockGuardStance: true,
        grantRelicId: 'super_battery',
        summaryText: '契約成立！穩守章已封印，小隊獲得【🔋 超導電池】全力進攻！',
        isRiskyResult: true,
      }),
    },
    choiceB: {
      label: '⚖️ 婉拒交易，抄錄常規筆記',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '倍率 +0.1x',
      resolve: () => ({
        multDelta: 0.1,
        summaryText: '抄錄了幾條有用的詞根線索，本局倍率微升 +0.1x。',
      }),
    },
  },
  {
    id: 'deadnet_merchant',
    code: 'EVT-05 // BLACK MARKET',
    title: '死海黑市數據商',
    speaker: 'kael',
    story: '陰影處出現一名傭兵出身的黑市商人，他對你的艦體能源虎視眈眈，但也擺出了稀有的裝備盒。',
    choiceA: {
      label: '🩸 獻出 1 格艦體耐久換巨款',
      tag: 'SACRIFICE',
      riskText: '艦體耐久 -1',
      rewardText: '立刻獲得 +95 遠征幣 ＋ 倍率 +0.2x',
      resolve: () => ({
        hpDelta: -1,
        bankCoinsDelta: 95,
        multDelta: 0.2,
        summaryText: '以 1 格耐久換得 +95 遠征幣與倍率提升，這筆買賣夠狠！',
        isRiskyResult: true,
      }),
    },
    choiceB: {
      label: '💰 支付 35 遠征幣盲抽遺物',
      tag: 'MYSTERY',
      riskText: '花費 35 遠征幣',
      rewardText: '獲得【⏳ 時間錨定儀】',
      resolve: () => ({
        bankCoinsDelta: -35,
        grantRelicId: 'time_anchor',
        summaryText: '開出稀有的【⏳ 時間錨定儀】！本局首次失誤將自動時光倒流！',
      }),
    },
  },
  {
    id: 'signal_distress',
    code: 'EVT-06 // SOS SIGNAL',
    title: '受困小隊求救訊號',
    speaker: 'lyra',
    story: '雷達收到一支新兵小隊的微弱求救！衝進病毒風暴救人會損耗外甲，但他們手上握有珍貴的裝備箱。',
    choiceA: {
      label: '🚀 頂著風暴強行救援',
      tag: 'HEROIC',
      riskText: '艦體耐久 -1',
      rewardText: '獲得【🛡️ 普羅米修斯備用甲】＋ +60 遠征幣',
      resolve: () => ({
        hpDelta: -1,
        bankCoinsDelta: 60,
        grantRelicId: 'aegis_plating',
        summaryText: '成功救出全體新兵！雖扣 1 耐久，但獲贈備用裝甲與 +60 謝禮！',
      }),
    },
    choiceB: {
      label: '📡 轉發座標由總部接手',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '回復 1 格耐久',
      resolve: () => ({
        hpDelta: 1,
        summaryText: '總部已接手搜救，你的小隊趁機休整回復了 +1 格艦體耐久。',
      }),
    },
  },
  {
    id: 'babel_echo',
    code: 'EVT-07 // TIME DILATION',
    title: '巴別塔時間殘響',
    speaker: 'kael',
    story: '空間出現詭異的語法時間折疊！穿過它會令下一場作戰計時加速，但整趟遠征的收益倍率會暴漲！',
    choiceA: {
      label: '⏱️ 穿過時間折疊裂縫',
      tag: 'SPEED RUN',
      riskText: '下一場每題限時 -25%',
      rewardText: '遠征倍率直接 +0.5x！',
      resolve: () => ({
        nextTimePenalty: 0.25,
        multDelta: 0.5,
        summaryText: '進入高速時間流！倍率暴漲 +0.5x，但下一戰計時將大幅加快！',
        isRiskyResult: true,
      }),
    },
    choiceB: {
      label: '🛡️ 穩定航道穩步前進',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '回復 1 耐久 ＋ 護盾 +1',
      resolve: () => ({
        hpDelta: 1,
        shieldDelta: 1,
        summaryText: '避開時間異常，小隊同步率回穩（耐久 +1、護盾 +1）。',
      }),
    },
  },
  {
    id: 'abandoned_armory',
    code: 'EVT-08 // ARMORY CACHE',
    title: '廢棄重工軍械庫',
    speaker: 'lyra',
    story: '發現一座未完全鎖死的重工武器倉，裡面放著過載型司書紅筆——但門鎖有 50% 機會觸發防盜電網！',
    choiceA: {
      label: '🔓 伸手搶奪禁忌裝備（50/50）',
      tag: '50/50 RISK',
      riskText: '50% 觸電扣 1 耐久',
      rewardText: '必得【✂️ 司書紅筆・過載版】＋ +40 幣',
      resolve: () => {
        const zapped = Math.random() < 0.5;
        return {
          hpDelta: zapped ? -1 : 0,
          bankCoinsDelta: 40,
          grantRelicId: 'crimson_pen',
          summaryText: zapped
            ? '⚡ 觸發防盜電網（耐久 -1）！但仍成功奪得【✂️ 司書紅筆・過載版】與 +40 幣！'
            : '✨ 完美閃過感應器！無傷取得【✂️ 司書紅筆・過載版】與 +40 幣！',
          isRiskyResult: zapped,
        };
      },
    },
    choiceB: {
      label: '📦 只拿走外圍安全物資',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '遠征幣 +25',
      resolve: () => ({
        bankCoinsDelta: 25,
        summaryText: '安全拿走外圍能源電池（+25 遠征幣）。',
      }),
    },
  },
  {
    id: 'phantom_broadcast',
    code: 'EVT-09 // PHANTOM TAPE',
    title: '幽靈頻道加密廣播',
    speaker: 'lyra',
    story: '收音機突然自動啟動，傳出一段帶反諷語氣的英文殘片！判斷出說話者真實語氣即可奪走古董磁頭！',
    gamble: {
      question: 'Speaker says: "Oh great, another solar storm right before launch. Just what I wanted." What is the tone?',
      options: ['Sarcastic and frustrated', 'Truly excited', 'Deeply grateful', 'Completely sleepy'],
      answer: 'Sarcastic and frustrated',
      winOutcome: {
        bankCoinsDelta: 70,
        grantRelicId: 'retro_head',
        summaryText: '📻 精準識破反諷語氣！獲得 +70 遠征幣與【📻 降噪古董磁頭】！',
      },
      loseOutcome: {
        multDelta: -0.2,
        summaryText: '⚠️ 被幽靈頻道誤導！本局遠征倍率下降 -0.2x。',
        isRiskyResult: true,
      },
    },
    choiceA: {
      label: '🎧 接入頻道破譯語氣賭局',
      tag: 'GAMBLE',
      riskText: '答錯倍率 -0.2x',
      rewardText: '答啱 +70 幣 ＋【📻 降噪磁頭】',
      isGamble: true,
      resolve: () => ({ summaryText: '' }),
    },
    choiceB: {
      label: '🔇 直接切斷雜訊來源',
      tag: 'SAFE',
      riskText: '無風險',
      rewardText: '遠征幣 +15',
      resolve: () => ({
        bankCoinsDelta: 15,
        summaryText: '果斷切斷幽靈雜訊，保持頻道純淨（+15 遠征幣）。',
      }),
    },
  },
  {
    id: 'quantum_mirror',
    code: 'EVT-10 // QUANTUM MIRROR',
    title: '量子鏡像增幅器',
    speaker: 'kael',
    story: '罕見的深海量子鏡像體！啟動它能讓你本局累積的戰利品大幅倍增，但代價是直接召喚精英級壓力！',
    choiceA: {
      label: '🔮 啟動量子倍增（高壓孤注一擲）',
      tag: 'ALL-IN',
      riskText: '下場強制升級精英戰且耐久 -1',
      rewardText: '本局倍率直接 +0.6x ＋ +80 遠征幣！',
      resolve: () => ({
        hpDelta: -1,
        bankCoinsDelta: 80,
        multDelta: 0.6,
        forceNextElite: true,
        summaryText: '🔮 量子倍增完成！倍率直衝 +0.6x 並獲 +80 幣，前方高能警報響起！',
        isRiskyResult: true,
      }),
    },
    choiceB: {
      label: '💠 吸收柔和餘波修復艦體',
      tag: 'HEAL',
      riskText: '無風險',
      rewardText: '艦體耐久 +1（滿血改送 +30 幣）',
      resolve: () => ({
        hpDelta: 1,
        bankCoinsDelta: 15,
        summaryText: '溫和量子餘波修復了艦體裂痕（耐久 +1，順收 +15 幣）。',
      }),
    },
  },
];

// 🗺️ 動態生成一局 4 層 Roguelite 深潛分岔星圖（每次開局隨機洗牌事件與精英節點）
export function generateSectorRunMap(silentMode: boolean): RogueliteMapNode[] {
  const modeForMid: SubjectMode = silentMode ? 'grammar' : 'listening';
  const randMidRight: RogueliteNodeType = Math.random() < 0.55 ? 'event' : 'elite';
  const randDeepLeft: RogueliteNodeType = Math.random() < 0.5 ? 'elite' : 'combat';
  const randDeepMid: RogueliteNodeType = Math.random() < 0.65 ? 'event' : 'supply';

  return [
    // Layer 0 (淺海入口：兩條開局路線)
    {
      id: 'L0_A',
      layer: 0,
      x: 32,
      y: 14,
      type: 'combat',
      mode: 'vocab',
      code: 'C-01',
      label: '無線電求生',
      nextIds: ['L1_A', 'L1_B'],
      cleared: false,
      revealed: true,
    },
    {
      id: 'L0_B',
      layer: 0,
      x: 68,
      y: 14,
      type: 'event',
      mode: 'vocab',
      code: '?',
      label: '不期而遇',
      nextIds: ['L1_B', 'L1_C'],
      cleared: false,
      revealed: true,
    },
    // Layer 1 (中層分岔：戰爭迷霧遮蓋，打通第 0 層後聲納點亮)
    {
      id: 'L1_A',
      layer: 1,
      x: 20,
      y: 40,
      type: 'combat',
      mode: 'grammar',
      code: 'E-02',
      label: '閘口捉假員',
      nextIds: ['L2_A', 'L2_B'],
      cleared: false,
      revealed: false,
    },
    {
      id: 'L1_B',
      layer: 1,
      x: 50,
      y: 40,
      type: randMidRight,
      mode: 'grammar',
      code: randMidRight === 'event' ? '?' : 'ELITE',
      label: randMidRight === 'event' ? '風險抉擇' : '高危精英戰',
      nextIds: ['L2_A', 'L2_B', 'L2_C'],
      cleared: false,
      revealed: false,
    },
    {
      id: 'L1_C',
      layer: 1,
      x: 80,
      y: 40,
      type: 'combat',
      mode: modeForMid,
      code: silentMode ? 'E-03' : 'F-02',
      label: silentMode ? '閘口覆核' : '深夜調配室',
      nextIds: ['L2_B', 'L2_C'],
      cleared: false,
      revealed: false,
    },
    // Layer 2 (深海層)
    {
      id: 'L2_A',
      layer: 2,
      x: 24,
      y: 66,
      type: randDeepLeft,
      mode: 'vocab',
      code: randDeepLeft === 'elite' ? 'ELITE' : 'V-03',
      label: randDeepLeft === 'elite' ? '精英生字戰' : '深海偵察',
      nextIds: ['L3_BOSS'],
      cleared: false,
      revealed: false,
    },
    {
      id: 'L2_B',
      layer: 2,
      x: 50,
      y: 66,
      type: randDeepMid,
      mode: 'grammar',
      code: randDeepMid === 'event' ? '?' : 'SUPPLY',
      label: randDeepMid === 'event' ? '深淵事件' : '緊急補給站',
      nextIds: ['L3_BOSS'],
      cleared: false,
      revealed: false,
    },
    {
      id: 'L2_C',
      layer: 2,
      x: 76,
      y: 66,
      type: 'supply',
      mode: modeForMid,
      code: 'SUPPLY',
      label: '戰術補給站',
      nextIds: ['L3_BOSS'],
      cleared: false,
      revealed: false,
    },
    // Layer 3 (深淵領主核心)
    {
      id: 'L3_BOSS',
      layer: 3,
      x: 50,
      y: 89,
      type: 'boss',
      mode: 'vocab',
      code: 'BOSS',
      label: '扇區領主核心',
      nextIds: [],
      cleared: false,
      revealed: true,
    },
  ];
}

export function getInitialHullHp(levelGroup: LevelGroup): number {
  return levelGroup === 'SP' ? 4 : 3;
}

export function pickRandomRelics(exclude: RelicId[], count = 3): TacticalRelic[] {
  const pool = TACTICAL_RELICS.filter((r) => !exclude.includes(r.id));
  return pool.sort(() => 0.5 - Math.random()).slice(0, count);
}
