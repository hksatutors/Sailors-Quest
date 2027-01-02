import type { FactionKey, Operator, SquadPresets, SubjectMode } from '../types/game';

/**
 * ⚡ N.O.A.H. 3.0 幹員技能與小隊共鳴核心引擎 (100% 數據驅動對接 Operator_Pool)
 *
 * 階級規範：
 * - SSR (5%) ：👑 隊長技（放小隊 1 號位觸發）＋ ⚡ 強力主動技 ＋ 🔮 強力被動技
 * - SR  (25%)：🔮 強力常駐被動技（若 Operator_Pool 有填 Active_Code 亦可同時發動主動技）
 * - R   (70%)：⚡ 低費實戰主動技（1–2 SP 快充，新手極好用）
 *
 * 疊星獎勵（重覆抽中 Duplicate_Count）：
 * - ★2 以上：主動技 SP 消耗 -1（最低 1 SP）或被動效果強化 +25%
 * - ★4 以上：全隊額外 +10% 信用點與經驗值加成
 */

export type ActiveSkillEffectKind =
  | 'SNIPE_SOLVE'
  | 'PRUNE_WRONG'
  | 'DEEP_INTEL'
  | 'AEGIS_SHIELD'
  | 'COMBO_OVERDRIVE'
  | 'AUDIO_LOCK';

export interface ActiveSkillMeta {
  kind: ActiveSkillEffectKind;
  nameZh: string;
  shortTag: string;
  descZh: string;
  baseCost: number;
}

/** ⏳ 幹員主動技冷卻回合數（防無腦連放：破防直擊 CD 3 題，其餘戰術技 CD 2 題，冷卻中不充能 SP） */
export function getSkillCooldownTurns(skill: ActiveSkillMeta): number {
  if (skill.kind === 'SNIPE_SOLVE') return 3;
  return 2;
}

/** 每推進 1 題／波次，將所有冷卻中幹員 CD - 1 */
export function tickSkillCooldowns(prev: Record<string, number>): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [id, cd] of Object.entries(prev)) {
    if (cd > 1) next[id] = cd - 1;
  }
  return next;
}

export interface PassiveSkillMeta {
  code: string;
  nameZh: string;
  descZh: string;
  startShields?: number;
  startSp?: number;
  bonusHp?: number;
  coinMultBonus?: number;
  expMultBonus?: number;
  modeCoinBonus?: Partial<Record<SubjectMode, number>>;
  modeExpBonus?: Partial<Record<SubjectMode, number>>;
  freeSubtitle?: boolean;
  extraSpEvery2Hits?: boolean;
  comboSpOn2?: boolean;
  bossKillCoins?: number;
}

export interface LeaderAuraMeta {
  nameZh: string;
  descZh: string;
  startShields?: number;
  startSp?: number;
  coinMultBonus?: number;
  expMultBonus?: number;
  modeExpBonus?: Partial<Record<SubjectMode, number>>;
  shieldRefundCoins?: number;
}

export interface ResolvedOperatorKit {
  operator: Operator;
  stars: number;
  effectiveCost: number;
  active: ActiveSkillMeta | null;
  passive: PassiveSkillMeta | null;
  leaderAura: LeaderAuraMeta | null;
}

export interface ComputedSquadBuffs {
  leaderOp: Operator | null;
  leaderAura: LeaderAuraMeta | null;
  startShields: number;
  startSp: number;
  bonusHp: number;
  coinMult: number;
  expMult: number;
  freeSubtitle: boolean;
  extraSpEvery2Hits: boolean;
  comboSpOn2: boolean;
  bossKillCoins: number;
  shieldRefundCoins: number;
  activePassiveLabels: string[];
}

// === 全部 20 個 Operator_Pool Active_Code 實戰效果對照 ===
const ACTIVE_CODE_MAP: Record<string, Omit<ActiveSkillMeta, 'baseCost'>> = {
  // SSR 強力主動技
  ACT_OVERCLOCK: {
    kind: 'SNIPE_SOLVE',
    nameZh: '超頻解析',
    shortTag: '一鍵破防',
    descZh: '直接鎖定當前目標正解（無線電秒空投／閘口揭穿破綻／調配室鎖定兩層配方）！',
  },
  ACT_DEEP_SCAN: {
    kind: 'DEEP_INTEL',
    nameZh: '深度掃描',
    shortTag: '全景透視',
    descZh: '透視核心語境、字根／文法破綻類型或客人改口關鍵句，零扣分免費解鎖情報！',
  },
  ACT_DECRYPT_KEY: {
    kind: 'SNIPE_SOLVE',
    nameZh: '破譯直通',
    shortTag: '王牌狙擊',
    descZh: '傭兵王牌直擊：瞬間破解當前頻道／假幹員偽裝／調酒配方並觸發暴擊賞金！',
  },
  ACT_PROB_FIX: {
    kind: 'PRUNE_WRONG',
    nameZh: '機率校準',
    shortTag: '精準剔除',
    descZh: '剔除 2 個錯誤選項／標示閘口高危錯字區／自動精準倒入正確調酒基底！',
  },

  // R 級快充實戰主動技 (URC)
  ACT_AUDIO_SLICE: {
    kind: 'AUDIO_LOCK',
    nameZh: '聲軌切片',
    shortTag: '慢速鎖音',
    descZh: '以 0.80x 清晰慢速重播關鍵語音並免費解鎖字幕／線索！',
  },
  ACT_EMP: {
    kind: 'PRUNE_WRONG',
    nameZh: 'EMP 脈衝',
    shortTag: '干擾清除',
    descZh: '電磁脈衝清除 2 個干擾錯項／定位破綻區／鎖定正確基底！',
  },
  ACT_TACTICAL_RECALL: {
    kind: 'AEGIS_SHIELD',
    nameZh: '戰術撤回',
    shortTag: '護盾修復',
    descZh: '立即展開 +1 容錯護盾（抵擋失誤保連擊）並回復 +1 艦體耐久！',
  },
  ACT_COMBO_SURGE: {
    kind: 'COMBO_OVERDRIVE',
    nameZh: '連擊狂潮',
    shortTag: '2x 狂飆',
    descZh: '下一次答中獲得 2.0x 雙倍信用點與 +50% EXP，並額外疊加連擊！',
  },

  // R 級 (Scribes)
  ACT_INVERTED_CLUE: {
    kind: 'PRUNE_WRONG',
    nameZh: '逆向線索',
    shortTag: '排除錯項',
    descZh: '反推邏輯剔除 2 個錯誤干擾選項／標記錯字範圍／填入正確基底！',
  },
  ACT_ETYMOLOGY_PROBE: {
    kind: 'DEEP_INTEL',
    nameZh: '字根探針',
    shortTag: '詞源透視',
    descZh: '即時揭曉目標詞字根、首字母與語境關鍵線索！',
  },
  ACT_SYNTAX_BLUEPRINT: {
    kind: 'DEEP_INTEL',
    nameZh: '語法藍圖',
    shortTag: '結構掃描',
    descZh: '掃描句子語法結構，直接標示破綻類型與關鍵提示！',
  },
  ACT_MORPHO_LOCK: {
    kind: 'PRUNE_WRONG',
    nameZh: '詞形固化',
    shortTag: '鎖定範圍',
    descZh: '鎖定正確詞形並排除 2 個干擾選項／縮小破綻範圍！',
  },

  // R 級 (Guild)
  ACT_DATA_LENS: {
    kind: 'DEEP_INTEL',
    nameZh: '數據透鏡',
    shortTag: '情報標記',
    descZh: '透視核心英文線索與改口陷阱句，提升命中準確率！',
  },
  ACT_ACOUSTIC_FILTER: {
    kind: 'AUDIO_LOCK',
    nameZh: '聲學濾波',
    shortTag: '雜訊過濾',
    descZh: '過濾環境雜訊、慢速清晰重播語音並高亮核心關鍵句！',
  },
  ACT_DECOY_SWEEP: {
    kind: 'SNIPE_SOLVE',
    nameZh: '光學誘餌',
    shortTag: '精準破局',
    descZh: '識破敵方誘餌，直接狙擊破解當前難關！',
  },
  ACT_RECYCLE_PROTOCOL: {
    kind: 'AEGIS_SHIELD',
    nameZh: '能量回收',
    shortTag: '護盾充能',
    descZh: '回收失誤風險：展開 +1 容錯護盾並回復艦體耐久！',
  },

  // R 級 (Prometheus)
  ACT_GRAV_ORDER: {
    kind: 'PRUNE_WRONG',
    nameZh: '引力對齊',
    shortTag: '秩序校準',
    descZh: '以引力場剔除 2 個錯誤選項／標示錯字高危區／注入正確基底！',
  },
  ACT_VOWEL_ILLUMINATION: {
    kind: 'DEEP_INTEL',
    nameZh: '全息母音',
    shortTag: '線索照亮',
    descZh: '點亮生字首字母與語境提示，或免費開啟調配室線索！',
  },
  ACT_PRECISION_ECHO: {
    kind: 'AUDIO_LOCK',
    nameZh: '慢速聚焦',
    shortTag: '清晰回放',
    descZh: '慢速重播關鍵語音並免費顯示重點對白線索！',
  },
  ACT_NEURAL_ANCHOR: {
    kind: 'AEGIS_SHIELD',
    nameZh: '全息錨定',
    shortTag: '防禦護盾',
    descZh: '展開重工容錯護盾，完全抵擋下一次答錯並保住連擊！',
  },
};

// === 全部 12 個 Operator_Pool Passive_Code 常駐被動對照 ===
const PASSIVE_CODE_MAP: Record<string, PassiveSkillMeta> = {
  // SSR 強力被動
  PAS_SHIELD_OVERLOAD: {
    code: 'PAS_SHIELD_OVERLOAD',
    nameZh: '護盾過載',
    descZh: '開局自動獲得 +1 容錯護盾（擋一次失誤且不斷連擊）！',
    startShields: 1,
  },
  PAS_GRAMMAR_MAESTRO: {
    code: 'PAS_GRAMMAR_MAESTRO',
    nameZh: '文法大師',
    descZh: '歸艦閘口（文法）獲得 +30% 經驗與信用點，其他模式 +10% EXP！',
    expMultBonus: 0.1,
    modeExpBonus: { grammar: 0.2 },
    modeCoinBonus: { grammar: 0.3 },
  },
  PAS_BOUNTY_CONTRACT: {
    code: 'PAS_BOUNTY_CONTRACT',
    nameZh: '賞金合約',
    descZh: '全戰區信用點 +25%，擊破領主 Boss 額外 +35 CR 賞金！',
    coinMultBonus: 0.25,
    bossKillCoins: 35,
  },
  PAS_CHAIN_REACTION: {
    code: 'PAS_CHAIN_REACTION',
    nameZh: '連鎖反應',
    descZh: '每達成 2 連擊，全體小隊額外回復 +1 SP 加速開大！',
    comboSpOn2: true,
    expMultBonus: 0.1,
  },

  // SR 專屬強力被動
  PAS_FATIGUE_BUFFER: {
    code: 'PAS_FATIGUE_BUFFER',
    nameZh: '防過勞補正',
    descZh: '開局艦體耐久 +1 HP，並額外獲得 +10% 經驗值！',
    bonusHp: 1,
    expMultBonus: 0.1,
  },
  PAS_AUDITORY_FOCUS: {
    code: 'PAS_AUDITORY_FOCUS',
    nameZh: '聽覺特化',
    descZh: '深夜調配室（聆聽）收益 +25%，且查看字幕零扣分！',
    modeCoinBonus: { listening: 0.25 },
    modeExpBonus: { listening: 0.25 },
    freeSubtitle: true,
  },
  PAS_LEXICAL_INSIGHT: {
    code: 'PAS_LEXICAL_INSIGHT',
    nameZh: '詞性感知',
    descZh: '無線電求生（生字）經驗與信用點 +25%！',
    modeCoinBonus: { vocab: 0.25 },
    modeExpBonus: { vocab: 0.25 },
  },
  PAS_SUFFIX_DECONSTRUCT: {
    code: 'PAS_SUFFIX_DECONSTRUCT',
    nameZh: '後綴拆解',
    descZh: '生字與文法關卡經驗值 +20%！',
    modeExpBonus: { vocab: 0.2, grammar: 0.2 },
  },
  PAS_BACKDOOR_ACCESS: {
    code: 'PAS_BACKDOOR_ACCESS',
    nameZh: '駭客後門',
    descZh: '開局全隊立即 +1 SP，第 1 題就能發動低費主動技！',
    startSp: 1,
  },
  PAS_SPEED_RESONANCE: {
    code: 'PAS_SPEED_RESONANCE',
    nameZh: '疾速同調',
    descZh: '全戰區經驗值 +15%，連戰刷分效率大幅提升！',
    expMultBonus: 0.15,
  },
  PAS_TACTICAL_CADENCE: {
    code: 'PAS_TACTICAL_CADENCE',
    nameZh: '能量同調',
    descZh: '每答對 2 題，全體小隊額外 +1 SP 充能！',
    extraSpEvery2Hits: true,
  },
  PAS_PRECISION_TUNING: {
    code: 'PAS_PRECISION_TUNING',
    nameZh: '精準調頻',
    descZh: '文法與聆聽模式信用點 +22%！',
    modeCoinBonus: { grammar: 0.22, listening: 0.22 },
  },
};

// === SSR 專屬隊長技（編入小隊 1 號位即自動啟動全隊光環！） ===
const SSR_LEADER_AURAS: Record<string, LeaderAuraMeta> = {
  OP_SSR_01: {
    nameZh: '正規軍威',
    descZh: '【隊長光環】全隊開局 +1 SP，全場經驗與信用點 +15%！',
    startSp: 1,
    coinMultBonus: 0.15,
    expMultBonus: 0.15,
  },
  OP_SSR_02: {
    nameZh: '司書聖域律令',
    descZh: '【隊長光環】全隊開局 +1 SP，文法與生字經驗額外 +22%！',
    startSp: 1,
    modeExpBonus: { grammar: 0.22, vocab: 0.22 },
  },
  OP_SSR_03: {
    nameZh: '暴利法則',
    descZh: '【隊長光環】全場信用點 +25%，經驗 +12%，刷幣首選！',
    coinMultBonus: 0.25,
    expMultBonus: 0.12,
  },
  OP_SSR_04: {
    nameZh: '重工裝甲共振',
    descZh: '【隊長光環】開局額外 +1 容錯護盾，每次擋傷反饋 +30 CR！',
    startShields: 1,
    shieldRefundCoins: 30,
  },
};

const FACTION_DEFAULT_ACTIVE: Record<FactionKey, Omit<ActiveSkillMeta, 'baseCost'>> = {
  URC: {
    kind: 'DEEP_INTEL',
    nameZh: '情報共振',
    shortTag: '線索透視',
    descZh: '揭示核心語境線索與關鍵詞提示！',
  },
  Scribes: {
    kind: 'PRUNE_WRONG',
    nameZh: '誤差校對',
    shortTag: '排除錯項',
    descZh: '排除 2 個干擾選項／標記錯字區／鎖定正確基底！',
  },
  Guild: {
    kind: 'SNIPE_SOLVE',
    nameZh: '戰術狙擊',
    shortTag: '直擊破防',
    descZh: '精準狙擊鎖定當前目標正解！',
  },
  Prometheus: {
    kind: 'AEGIS_SHIELD',
    nameZh: '容錯封條',
    shortTag: '護盾展開',
    descZh: '展開 +1 容錯護盾抵擋失誤並保住連擊！',
  },
};

const FACTION_DEFAULT_LEADER_AURA: Record<FactionKey, LeaderAuraMeta> = {
  URC: SSR_LEADER_AURAS.OP_SSR_01,
  Scribes: SSR_LEADER_AURAS.OP_SSR_02,
  Guild: SSR_LEADER_AURAS.OP_SSR_03,
  Prometheus: SSR_LEADER_AURAS.OP_SSR_04,
};

/**
 * 解析單一幹員的完整技能組（SSR 隊長+主動+被動 / SR 強力被動或主動 / R 實戰主動）
 */
export function resolveOperatorKit(op: Operator): ResolvedOperatorKit {
  const stars = Math.max(0, Number(op.currentStars ?? op.duplicateCount ?? 0) || 0);
  const activeCode = String(op.activeCode || '').trim().toUpperCase();
  const passiveCode = String(op.passiveCode || '').trim().toUpperCase();

  // 1. Active Skill：SSR 與 R 必定具備；SR 若 Operator_Pool 有填 Active_Code 亦自動啟用
  let active: ActiveSkillMeta | null = null;
  const shouldHaveActive = op.rarity === 'SSR' || op.rarity === 'R' || Boolean(activeCode);
  if (shouldHaveActive) {
    const matched = ACTIVE_CODE_MAP[activeCode] || FACTION_DEFAULT_ACTIVE[op.factionKey];
    const baseCost = Math.max(1, Number(op.chargeCost) || (op.rarity === 'R' ? 1 : 2));
    active = {
      ...matched,
      nameZh: op.activeSkill && op.activeSkill !== '戰術解析' ? op.activeSkill : matched.nameZh,
      baseCost,
    };
  }

  // ★2 以上主動技 SP 消耗減 1（最低 1 SP），讓重覆抽卡真正變強！
  const effectiveCost = active ? Math.max(1, active.baseCost - (stars >= 2 ? 1 : 0)) : 0;

  // 2. Passive Skill：SSR 與 SR 具備（完全對接 Operator_Pool Passive_Code，支援日後新角 fallback）
  let passive: PassiveSkillMeta | null = null;
  if (op.rarity === 'SSR' || op.rarity === 'SR' || Boolean(passiveCode)) {
    const matchedPassive = PASSIVE_CODE_MAP[passiveCode];
    if (matchedPassive) {
      passive = {
        ...matchedPassive,
        nameZh: op.passiveSkill || matchedPassive.nameZh,
      };
    } else if (op.rarity === 'SSR' || op.rarity === 'SR') {
      passive = {
        code: passiveCode || `PAS_${op.factionKey.toUpperCase()}`,
        nameZh: op.passiveSkill || `${op.factionKey} 戰術增幅`,
        descZh: '常駐提升全隊 +15% 信用點與經驗產出！',
        coinMultBonus: 0.15,
        expMultBonus: 0.15,
      };
    }
  }

  // 3. SSR 專屬隊長技（只有 SSR 擁有，編入第 1 號位觸發！）
  let leaderAura: LeaderAuraMeta | null = null;
  if (op.rarity === 'SSR') {
    const presetAura = SSR_LEADER_AURAS[op.cardId] || FACTION_DEFAULT_LEADER_AURA[op.factionKey];
    leaderAura = {
      ...presetAura,
      nameZh: op.leaderAura ? op.leaderAura : presetAura.nameZh,
    };
  }

  return {
    operator: op,
    stars,
    effectiveCost,
    active,
    passive,
    leaderAura,
  };
}

/**
 * 取得目前激活小隊陣容（依 Preset 1–3，最多 5 人；若尚未編隊則自動帶入前 5 名幹員）
 */
export function getActiveBattleSquad(inventory: Operator[], presets: SquadPresets): Operator[] {
  const ids =
    presets.activeIndex === 2
      ? presets.preset2
      : presets.activeIndex === 3
      ? presets.preset3
      : presets.preset1;
  const mapped = (ids || [])
    .map((cid) => inventory.find((o) => o.cardId === cid))
    .filter((o): o is Operator => Boolean(o));
  return mapped.length > 0 ? mapped.slice(0, 5) : inventory.slice(0, 5);
}

/**
 * 計算整支 5 人小隊在指定模式（vocab / grammar / listening）的常駐加成總和
 */
export function computeSquadBuffs(squad: Operator[], mode: SubjectMode): ComputedSquadBuffs {
  const leaderOp = squad[0] || null;
  const leaderKit = leaderOp ? resolveOperatorKit(leaderOp) : null;
  const leaderAura = leaderKit?.leaderAura || null;

  let startShields = leaderAura?.startShields || 0;
  let startSp = leaderAura?.startSp || 0;
  let bonusHp = 0;
  let coinBonus = leaderAura?.coinMultBonus || 0;
  let expBonus = (leaderAura?.expMultBonus || 0) + (leaderAura?.modeExpBonus?.[mode] || 0);
  let freeSubtitle = false;
  let extraSpEvery2Hits = false;
  let comboSpOn2 = false;
  let bossKillCoins = 0;
  let shieldRefundCoins = leaderAura?.shieldRefundCoins || 0;
  const activePassiveLabels: string[] = [];

  if (leaderOp && leaderAura) {
    activePassiveLabels.push(`👑 ${leaderOp.nameZh}：${leaderAura.nameZh}`);
  }

  squad.forEach((op) => {
    const kit = resolveOperatorKit(op);
    const starBoost = kit.stars >= 2 ? 1.25 : 1.0;

    if (kit.stars >= 4) {
      coinBonus += 0.1;
      expBonus += 0.1;
    }

    if (kit.passive) {
      const p = kit.passive;
      startShields += p.startShields || 0;
      startSp += p.startSp || 0;
      bonusHp += p.bonusHp || 0;
      coinBonus += ((p.coinMultBonus || 0) + (p.modeCoinBonus?.[mode] || 0)) * starBoost;
      expBonus += ((p.expMultBonus || 0) + (p.modeExpBonus?.[mode] || 0)) * starBoost;
      if (p.freeSubtitle) freeSubtitle = true;
      if (p.extraSpEvery2Hits) extraSpEvery2Hits = true;
      if (p.comboSpOn2) comboSpOn2 = true;
      if (p.bossKillCoins) bossKillCoins += Math.round(p.bossKillCoins * starBoost);
      activePassiveLabels.push(`🔮 ${op.nameZh}：${p.nameZh}`);
    }
  });

  return {
    leaderOp,
    leaderAura,
    startShields: Math.min(3, startShields),
    startSp: Math.min(3, startSp),
    bonusHp: Math.min(2, bonusHp),
    coinMult: Number((1 + Math.min(1.2, coinBonus)).toFixed(2)),
    expMult: Number((1 + Math.min(1.2, expBonus)).toFixed(2)),
    freeSubtitle,
    extraSpEvery2Hits,
    comboSpOn2,
    bossKillCoins,
    shieldRefundCoins,
    activePassiveLabels,
  };
}

/**
 * 🚀 黃金新手起步小隊（方案 A：1 SR ＋ 3 R，橫跨四大勢力・保留抽 SSR 驚喜！）
 * - OP_SR_05【匿蹤客】傑克 (Guild / SR)：被動「駭客後門」開局全隊 +1 SP ➔ 第 1 題即能放技教學！
 * - OP_R_02 【宇宙少女】璐璐 (URC / R)：1 SP 主動「EMP 脈衝」（清除錯誤干擾）
 * - OP_R_06 【司書學徒】雪莉 (Scribes / R)：1 SP 主動「字根探針」（詞源與語境線索）
 * - OP_R_16 【勞碌社員】仁 (Prometheus / R)：1 SP 主動「全息錨定」（容錯護盾＋回血）
 */
export const STARTER_SQUAD_CARD_IDS = ['OP_SR_05', 'OP_R_02', 'OP_R_06', 'OP_R_16'] as const;

export function pickStarterSquadFromPool(pool: Operator[]): Operator[] {
  if (!pool || pool.length === 0) return [];
  const picked: Operator[] = [];
  for (const id of STARTER_SQUAD_CARD_IDS) {
    const found = pool.find((o) => o.cardId === id);
    if (found) picked.push({ ...found });
  }
  if (picked.length >= 4) return picked;

  const usedIds = new Set(picked.map((o) => o.cardId));
  const usedFactions = new Set(picked.map((o) => o.factionKey));
  if (!picked.some((o) => o.rarity === 'SR')) {
    const sr = pool.find((o) => o.rarity === 'SR' && !usedIds.has(o.cardId));
    if (sr) {
      picked.unshift({ ...sr });
      usedIds.add(sr.cardId);
      usedFactions.add(sr.factionKey);
    }
  }
  const allFactions: FactionKey[] = ['URC', 'Scribes', 'Guild', 'Prometheus'];
  for (const fac of allFactions) {
    if (picked.length >= 4) break;
    if (usedFactions.has(fac)) continue;
    const rOp = pool.find((o) => o.rarity === 'R' && o.factionKey === fac && !usedIds.has(o.cardId));
    if (rOp) {
      picked.push({ ...rOp });
      usedIds.add(rOp.cardId);
      usedFactions.add(fac);
    }
  }
  for (const op of pool) {
    if (picked.length >= 4) break;
    if (op.rarity !== 'SSR' && !usedIds.has(op.cardId)) {
      picked.push({ ...op });
      usedIds.add(op.cardId);
    }
  }
  return picked.length > 0 ? picked : pool.slice(0, 4).map((o) => ({ ...o }));
}
