import type { AchievementDef, CombatStance, EnemyEntry, FactionKey, LevelGroup, Operator, RankInfo, SubjectMode } from '../types/game';

export const APP_PUBLIC_URL = 'https://sq.saec-sos.com/';
export const API_URL = 'https://api.saec-sos.com/';
export const R2_BASE = 'https://assets.saec-sos.com';

const LEGACY_R2_ORIGIN_RE = /https:\/\/pub-2a6f35ae1aea46f3a4762ecf8c1a6eae\.r2\.dev/gi;

/** 自動將 Google Sheet 舊有 r2.dev 連結重寫為 Cloudflare 自訂域名 assets.saec-sos.com（全球 CDN ＋ 內地直連） */
export function normalizeR2Url(url: string): string {
  if (!url) return '';
  return url.replace(LEGACY_R2_ORIGIN_RE, R2_BASE);
}

export const OP_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360"><rect fill="#071018" width="100%" height="100%"/><text x="50%" y="50%" fill="#00e5ff" font-size="16" text-anchor="middle" font-family="monospace">N.O.A.H. SIGNAL</text></svg>'
  );

export const NAV_VOICE_BASE = `${R2_BASE}/Voice/Navigators/`;

export const NAVIGATORS = {
  lyra: {
    id: 'lyra' as const,
    nameZh: '萊拉 (Lyra)',
    title: '♀ 首席領航員',
    gender: 'Female' as const,
    voiceId: 'WUyjxM8OTY6l8LhTmdkq',
    img: `${R2_BASE}/Characters/Navigators/nav_female.png`,
    quotes: [
      {
        audioUrl: `${NAV_VOICE_BASE}lyra_quote_1.mp3`,
        en: "Welcome back to N.O.A.H., Captain! Let's keep our synchronization streak alive!",
        zh: '歡迎返嚟 N.O.A.H.，艦長！今日 3 分鐘值班令已經準備好啦！',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}lyra_quote_2.mp3`,
        en: "Don't worry about making mistakes! You can always review them in the Error Vault.",
        zh: '唔使怕批錯檔案！宿敵急件箱同考前急救艙隨時幫你雙倍討回！',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}lyra_quote_3.mp3`,
        en: 'Before each question, try selecting the Hack stance if you want double SP!',
        zh: '切換「⚡駭入授權章」可奪取雙倍 SP，系統會自動記住你上次用嘅戰術章！',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}lyra_quote_4.mp3`,
        en: "You've saved up quite a lot of Coins! Want to check out the Operation Supply Store?",
        zh: '信用點儲得好靚喎！記得去行動補給站換實體獎品或者招募新幹員！',
      },
    ],
  },
  kael: {
    id: 'kael' as const,
    nameZh: '凱爾 (Kael)',
    title: '♂ 戰術通信官',
    gender: 'Male' as const,
    voiceId: 'q1h5HGdnfVxp4TXTJRNN',
    img: `${R2_BASE}/Characters/Navigators/nav_male.png`,
    quotes: [
      {
        audioUrl: `${NAV_VOICE_BASE}kael_quote_1.mp3`,
        en: 'All tactical channels are clear, Captain. Which sector are we striking today?',
        zh: '死海網域全頻道暢通，艦長。今日從哪一個感染扇區開始深潛？',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}kael_quote_2.mp3`,
        en: 'Each sector Boss requires a specialized combat protocol. Stay sharp.',
        zh: '四大戰區領主各有專屬破防協議：格擋、駭入、符文與雷達狙擊，保持冷靜。',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}kael_quote_3.mp3`,
        en: 'When you are 100% confident, deploy the Overcharge stance for double damage.',
        zh: '有十足把握時蓋下「💥強襲授權章」，直接造成雙倍傷害與額外賞金。',
      },
      {
        audioUrl: `${NAV_VOICE_BASE}kael_quote_4.mp3`,
        en: 'Consistency is our strongest weapon. Never miss your daily supply drop.',
        zh: '持之以恆係最強武器。記得領取每日打卡與落堂空投密令。',
      },
    ],
  },
};

export const MEDIA_ASSETS = {
  gachaBanner: `${R2_BASE}/Characters/banner/gacha_banner_1.jpg`,
  videos: {
    login: `${R2_BASE}/Background/Login.mp4`,
    lobby: `${R2_BASE}/Background/Main_Menu.mp4`,
    vocab: `${R2_BASE}/Background/Vocab_basic.mp4`,
    vocabAdv: `${R2_BASE}/Background/Vocab_advanced.mp4`,
    grammar: `${R2_BASE}/Background/Academy.mp4`,
    listening: `${R2_BASE}/Background/Memory_Terminal.mp4`,
    briefing: `${R2_BASE}/Background/Briefing_room.mp4`,
    reward: `${R2_BASE}/Background/Reward_Scene.mp4`,
    gachaWarp: `${R2_BASE}/Background/gacha.mp4`,
    gachaReveal: `${R2_BASE}/Background/gacha_card_reveal.mp4`,
    // 後補資產自動掛載位：日後上傳即自動生效，未上傳前優雅使用全息動畫
    ssrReveal: `${R2_BASE}/Background/SSR_Reveal.mp4`,
  },
  // 後補資產自動掛載位：Boss 出場挑釁語音（未上傳時自動靜音不報錯）
  bossVoices: {
    vocab: `${R2_BASE}/Voice/Boss/boss_taunt_vocab.mp3`,
    grammar: `${R2_BASE}/Voice/Boss/boss_taunt_grammar.mp3`,
    listening: `${R2_BASE}/Voice/Boss/boss_taunt_listening.mp3`,
  },
  // 後補資產自動掛載位：Roguelite 事件氛圍橫圖（16:9 JPG）
  eventBannerBase: `${R2_BASE}/Events/`,
  gachaBgm: `${R2_BASE}/Bgm/テセウスの船.mp3`,
  bgmList: [
    { name: '電子の海', url: `${R2_BASE}/Bgm/電子の海.mp3` },
    { name: 'Silent Walk', url: `${R2_BASE}/Bgm/Silent_walk.mp3` },
    { name: 'Color the Sky', url: `${R2_BASE}/Bgm/Color_the_sky.mp3` },
    { name: '深層同調', url: `${R2_BASE}/Bgm/深層同調.mp3` },
    { name: 'Beyond The Noise', url: `${R2_BASE}/Bgm/Beyond_The_Noise.mp3` },
    { name: 'Jack-In', url: `${R2_BASE}/Bgm/Jack-In.mp3` },
    { name: 'Open Your Network', url: `${R2_BASE}/Bgm/Open_Your_Network.mp3` },
  ],
  sfx: {
    login_success: [`${R2_BASE}/SFX/login_success.mp3`],
    login_fail: [`${R2_BASE}/SFX/login_fail.mp3`],
    click: [`${R2_BASE}/SFX/click.mp3`],
    stamp: [`${R2_BASE}/SFX/submit_answer.mp3`, `${R2_BASE}/SFX/click.mp3`],
    correct: [`${R2_BASE}/SFX/correct.mp3`],
    wrong: [`${R2_BASE}/SFX/wrong.mp3`],
    next: [`${R2_BASE}/SFX/nextquestion.mp3`],
    clear: [`${R2_BASE}/SFX/clear.mp3`],
    rank_up: [`${R2_BASE}/SFX/rank_up.mp3`],
    dossier_open: [`${R2_BASE}/SFX/dossier_open.mp3`],
    gacha_ssr: [`${R2_BASE}/SFX/gacha_ssr_stinger.mp3`],
    gacha_flip: [`${R2_BASE}/SFX/gacha_flip_sr.mp3`],
    gacha_flip_r: [`${R2_BASE}/SFX/gacha_flip_r.mp3`, `${R2_BASE}/SFX/click.mp3`],
    gacha_flip_sr: [`${R2_BASE}/SFX/gacha_flip_sr.mp3`, `${R2_BASE}/SFX/clear.mp3`],
    gacha_flip_ssr: [`${R2_BASE}/SFX/gacha_flip_ssr.mp3`, `${R2_BASE}/SFX/gacha_ssr_stinger.mp3`],
    hit_normal: [1, 2, 3, 4, 5].map((n) => `${R2_BASE}/SFX/sfx_hit_normal${n}.mp3`),
    hit_critical: [1, 2, 3].map((n) => `${R2_BASE}/SFX/sfx_hit_critical${n}.mp3`),
    skill_cast: [`${R2_BASE}/SFX/sfx_skill_cast1.mp3`, `${R2_BASE}/SFX/sfx_skill_cast2.mp3`],
    shield_block: [`${R2_BASE}/SFX/sfx_shield_block.mp3`],
    boss_alarm: [`${R2_BASE}/SFX/sfx_boss_alarm.mp3`],
    parry_clang: [`${R2_BASE}/SFX/sfx_parry_clang.mp3`, `${R2_BASE}/SFX/sfx_shield_block.mp3`],
    counter_slash: [`${R2_BASE}/SFX/sfx_counter_slash.mp3`, `${R2_BASE}/SFX/sfx_hit_critical1.mp3`],
    node_rotate: [`${R2_BASE}/SFX/sfx_node_rotate.mp3`, `${R2_BASE}/SFX/click.mp3`],
    rune_match: [`${R2_BASE}/SFX/sfx_rune_match.mp3`, `${R2_BASE}/SFX/sfx_skill_cast1.mp3`],
    railgun_fire: [`${R2_BASE}/SFX/sfx_railgun_fire.mp3`, `${R2_BASE}/SFX/sfx_hit_critical3.mp3`],
    // === 精細介面與實景互動音效掛載位（後補上傳 R2 /SFX/ 後自動覆蓋，未上傳時自動優雅退回既有音效） ===
    ui_tab: [`${R2_BASE}/SFX/ui_tab.mp3`, `${R2_BASE}/SFX/click.mp3`],
    pour_liquid: [`${R2_BASE}/SFX/pour_liquid.mp3`, `${R2_BASE}/SFX/sfx_node_rotate.mp3`],
    ice_clink: [`${R2_BASE}/SFX/ice_clink.mp3`, `${R2_BASE}/SFX/click.mp3`],
    shutter_slam: [`${R2_BASE}/SFX/shutter_slam.mp3`, `${R2_BASE}/SFX/sfx_shield_block.mp3`],
    paper_flip: [`${R2_BASE}/SFX/paper_flip.mp3`, `${R2_BASE}/SFX/dossier_open.mp3`],
    drink_slide: [`${R2_BASE}/SFX/drink_slide.mp3`, `${R2_BASE}/SFX/nextquestion.mp3`],
  },
};

export const FACTION_META: Record<
  FactionKey,
  { nameZh: string; shortEn: string; icon: string; color: string; tacticalDesc: string; dossierAbility: string }
> = {
  URC: {
    nameZh: '復興',
    shortEn: 'URC',
    icon: '🏛️',
    color: '#00e5ff',
    tacticalDesc: '情報共振：標記詞性、首字母與語法線索，並提升信用點產出',
    dossierAbility: '情報共振（顯示核心線索）',
  },
  Scribes: {
    nameZh: '司書',
    shortEn: 'Scribes',
    icon: '📜',
    color: '#a855f7',
    tacticalDesc: '誤差校對：自動排除干擾選項，標示短文關鍵證據段落',
    dossierAbility: '誤差校對（排除 2 個錯項）',
  },
  Guild: {
    nameZh: '傭兵',
    shortEn: 'Guild',
    icon: '⚔️',
    color: '#ff3366',
    tacticalDesc: '戰術狙擊：連擊加速與 Boss 破防暴擊，懸賞直接鎖定空位答案',
    dossierAbility: '戰術狙擊（直擊鎖定目標）',
  },
  Prometheus: {
    nameZh: '重工',
    shortEn: 'Prometheus',
    icon: '⚙️',
    color: '#f1c40f',
    tacticalDesc: '裝甲共振：提供防禦護盾與容錯封條，結算自動豁免失誤',
    dossierAbility: '段落護盾（失誤免扣血/分）',
  },
};

export function inferFactionKey(rawFaction?: string): FactionKey {
  const s = String(rawFaction || '').toUpperCase();
  if (s.includes('復興') || s.includes('URC') || s.includes('RECONSTRUCTION')) return 'URC';
  if (s.includes('司書') || s.includes('SCRIBE') || s.includes('SANCTUARY')) return 'Scribes';
  if (s.includes('傭兵') || s.includes('GUILD') || s.includes('DIVER')) return 'Guild';
  if (s.includes('重工') || s.includes('PROMETHEUS') || s.includes('HEAVY')) return 'Prometheus';
  return 'URC';
}

// 15 隻小怪 + 6 隻 Boss（完整對齊現有 R2 圖片，並可供威脅圖鑑收集＋日後無限擴充）
export const ENEMY_COMPENDIUM: EnemyEntry[] = [
  // Vocab Minions (5)
  { id: 'vocab_m01', mode: 'vocab', kind: 'minion', index: 1, name: '巡邏機械蜂', code: 'DRONE-V01', imageUrl: `${R2_BASE}/Enemies/minion_vocab_01.png`, lore: '盤旋在死海表層的基礎詞彙攔截機，專門吞噬零散字根。', firstKillReward: 30 },
  { id: 'vocab_m02', mode: 'vocab', kind: 'minion', index: 2, name: '前線輕裝人形', code: 'UNIT-V02', imageUrl: `${R2_BASE}/Enemies/minion_vocab_02.png`, lore: '攜帶干擾詞義模組的自律步兵，弱點在語境配對。', firstKillReward: 30 },
  { id: 'vocab_m03', mode: 'vocab', kind: 'minion', index: 3, name: '戰術傭兵斥候', code: 'SCOUT-V03', imageUrl: `${R2_BASE}/Enemies/minion_vocab_03.png`, lore: '高機動偵察體，常將目標單字藏於衍生詞偽裝中。', firstKillReward: 30 },
  { id: 'vocab_m04', mode: 'vocab', kind: 'minion', index: 4, name: '外圍突擊步兵', code: 'TROOP-V04', imageUrl: `${R2_BASE}/Enemies/minion_vocab_04.png`, lore: '以固定搭配錯誤發動突襲的前線感染單位。', firstKillReward: 30 },
  { id: 'vocab_m05', mode: 'vocab', kind: 'minion', index: 5, name: '自動防衛機甲', code: 'MECH-V05', imageUrl: `${R2_BASE}/Enemies/minion_vocab_05.png`, lore: '厚重外殼必須靠精準拼寫密鑰才能貫穿。', firstKillReward: 35 },
  // Vocab Bosses (2)
  { id: 'vocab_b01', mode: 'vocab', kind: 'boss', index: 1, name: '深淵收割者・貝希摩斯', code: 'BOSS-BEHEMOTH', imageUrl: `${R2_BASE}/Enemies/boss_vocab_01.png`, lore: '境外勘察區巨型領主，揮出真偽詞彙劍氣壓制小隊，需以盾劍一閃破防。', firstKillReward: 100 },
  { id: 'vocab_b02', mode: 'vocab', kind: 'boss', index: 2, name: '前線重裝領主・歌利亞', code: 'BOSS-GOLIATH', imageUrl: `${R2_BASE}/Enemies/boss_vocab_02.png`, lore: '高壓加密裝甲核心，需接通語境神經迴路使其短路。', firstKillReward: 100 },

  // Grammar Minions (5)
  { id: 'grammar_m01', mode: 'grammar', kind: 'minion', index: 1, name: '協議防衛哨兵', code: 'SENTINEL-G01', imageUrl: `${R2_BASE}/Enemies/minion_grammar_01.png`, lore: '透過在句子植入贅字來破壞通訊協議的藍圖守衛。', firstKillReward: 30 },
  { id: 'grammar_m02', mode: 'grammar', kind: 'minion', index: 2, name: '全息重盾騎士', code: 'KNIGHT-G02', imageUrl: `${R2_BASE}/Enemies/minion_grammar_02.png`, lore: '時態失衡就會瞬間修復護盾的工程防禦體。', firstKillReward: 30 },
  { id: 'grammar_m03', mode: 'grammar', kind: 'minion', index: 3, name: '時態審判守衛', code: 'WARDEN-G03', imageUrl: `${R2_BASE}/Enemies/minion_grammar_03.png`, lore: '扭曲過去與現在時間線的巴別塔執法機體。', firstKillReward: 30 },
  { id: 'grammar_m04', mode: 'grammar', kind: 'minion', index: 4, name: '語法因果律兵', code: 'CAUSAL-G04', imageUrl: `${R2_BASE}/Enemies/minion_grammar_04.png`, lore: '擅長以同義偷換概念混淆視聽的高階單位。', firstKillReward: 30 },
  { id: 'grammar_m05', mode: 'grammar', kind: 'minion', index: 5, name: '冰冷執法守衛', code: 'ENFORCER-G05', imageUrl: `${R2_BASE}/Enemies/minion_grammar_05.png`, lore: '嚴密看守微段落核心邏輯鏈的藍圖重兵。', firstKillReward: 35 },
  // Grammar Bosses (2)
  { id: 'grammar_b01', mode: 'grammar', kind: 'boss', index: 1, name: '法則裁決者・因果律', code: 'BOSS-CAUSALITY', imageUrl: `${R2_BASE}/Enemies/boss_grammar_01.png`, lore: '掌控語法邏輯矩陣的領主，需以四色陣營符文連攜瓦解裝甲。', firstKillReward: 100 },
  { id: 'grammar_b02', mode: 'grammar', kind: 'boss', index: 2, name: '聖域審判總長・米迦勒', code: 'BOSS-MICHAEL', imageUrl: `${R2_BASE}/Enemies/boss_grammar_02.png`, lore: '高階結構審判者，任何多餘贅字或時態偏差都會遭到反擊。', firstKillReward: 100 },

  // Listening Minions (5)
  { id: 'listening_m01', mode: 'listening', kind: 'minion', index: 1, name: '記憶雜訊異象', code: 'STATIC-L01', imageUrl: `${R2_BASE}/Enemies/minion_listening_01.png`, lore: '藏匿在泛黃磁帶檔案中的低頻雜訊體。', firstKillReward: 30 },
  { id: 'listening_m02', mode: 'listening', kind: 'minion', index: 2, name: '深淵情感幽靈', code: 'PHANTOM-L02', imageUrl: `${R2_BASE}/Enemies/minion_listening_02.png`, lore: '偽裝成反諷或猶豫語氣的聲音幻象，極易騙過粗心聽眾。', firstKillReward: 30 },
  { id: 'listening_m03', mode: 'listening', kind: 'minion', index: 3, name: '頻譜干擾妖魔', code: 'SPECTRE-L03', imageUrl: `${R2_BASE}/Enemies/minion_listening_03.png`, lore: '常在對話尾聲改口顛覆情報真偽的狡猾異象。', firstKillReward: 30 },
  { id: 'listening_m04', mode: 'listening', kind: 'minion', index: 4, name: '混沌潛意識體', code: 'ECHO-L04', imageUrl: `${R2_BASE}/Enemies/minion_listening_04.png`, lore: '重複回響偽造線索的記憶終端入侵者。', firstKillReward: 30 },
  { id: 'listening_m05', mode: 'listening', kind: 'minion', index: 5, name: '失真面具殘響', code: 'MASK-L05', imageUrl: `${R2_BASE}/Enemies/minion_listening_05.png`, lore: '透過同義轉述掩蓋真相的高級聲波感染體。', firstKillReward: 35 },
  // Listening Bosses (2)
  { id: 'listening_b01', mode: 'listening', kind: 'boss', index: 1, name: '意識吞噬者・利維坦', code: 'BOSS-LEVIATHAN', imageUrl: `${R2_BASE}/Enemies/boss_listening_01.png`, lore: '潛伏記憶終端深處的巨獸，需以全息雷達鎖定唯一真相浮游砲開火。', firstKillReward: 100 },
  { id: 'listening_b02', mode: 'listening', kind: 'boss', index: 2, name: '記憶暴食魔・阿巴頓', code: 'BOSS-ABADDON', imageUrl: `${R2_BASE}/Enemies/boss_listening_02.png`, lore: '吞噬整段歷史通訊的古神病毒，唯有聽破改口陷阱方能擊潰。', firstKillReward: 100 },
];

export const STANCE_CONFIG: Record<
  CombatStance,
  { label: string; stampText: string; desc: string; color: string; timeMult: number }
> = {
  normal: {
    label: '⚖️ 常規授權章',
    stampText: 'STANDARD ORDER',
    desc: '標準限時與傷害，無額外風險',
    color: '#00e5ff',
    timeMult: 1.0,
  },
  overcharge: {
    label: '💥 強襲授權章',
    stampText: 'OVERCHARGE',
    desc: '答對雙倍傷害 ＋12 信用點｜答錯多扣 1 護盾',
    color: '#ff3366',
    timeMult: 1.0,
  },
  guard: {
    label: '🛡️ 穩守授權章',
    stampText: 'GUARD PROTOCOL',
    desc: '答錯或超時免扣血｜答對不加連擊',
    color: '#38bdf8',
    timeMult: 1.15,
  },
  hack: {
    label: '⚡ 駭入授權章',
    stampText: 'OVERCLOCK HACK',
    desc: '限時縮短 35%｜答對雙倍充能 (+2 SP)',
    color: '#f1c40f',
    timeMult: 0.65,
  },
};

// 分齡合理動態限時表（秒）
export const ADAPTIVE_TIMER_CONFIG: Record<LevelGroup, { normalSec: number; longSec: number; counterSec: number }> = {
  SP: { normalSec: 40, longSec: 60, counterSec: 15 },
  JS: { normalSec: 28, longSec: 45, counterSec: 10 },
  HS: { normalSec: 20, longSec: 35, counterSec: 8 },
};

export const SUPPLY_STORE_ITEMS = {
  real: [
    { id: 'REAL_01', name: '🎁 戰術文具／貼紙盲盒', desc: '向導師出示核銷碼即可抽取實體盲盒 1 個', cost: 800 },
    { id: 'REAL_02', name: '🧋 特飲／零食補給券', desc: '課堂期間可兌換指定飲品或零食 1 份', cost: 1500 },
    { id: 'REAL_03', name: '🎴 動漫／精品抽獎券', desc: '參與中心限定精品實體抽獎 1 次', cost: 3000 },
    { id: 'REAL_04', name: '👑 免做堂課小測特權卡', desc: '可豁免一次常規堂課小測（需導師簽核）', cost: 5000 },
  ],
  virtual: [
    { id: 'STREAK_FREEZE', name: '🛡️ 連登斷簽保護晶片', desc: '立即增加 1 枚斷簽保護罩，忙於測驗亦不失連勝', cost: 250 },
    { id: 'VIRT_OVERCLOCK', name: '⚡ 開局全隊滿載晶片', desc: '下一場作戰開局時，全隊 5 人直接充滿 SP', cost: 250 },
    { id: 'VIRT_SKIN', name: '🎨 特典造型快速解鎖券', desc: '立即解鎖目前看板幹員的下一套特典造型', cost: 500 },
  ],
};

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  { id: 'first_shift', category: 'habit', icon: '⚓', title: '初次潛航執勤', captainTitleReward: '死海先鋒官', desc: '完成首次作戰計劃書批核任務', rewardCoins: 80, accent: '#00e5ff' },
  { id: 'streak_7', category: 'habit', icon: '🔥', title: '7 日神經同步', captainTitleReward: '不滅航燈', desc: '累計達成連續 7 日打卡執勤', rewardCoins: 200, accent: '#f59e0b' },
  { id: 'strike_master', category: 'mastery', icon: '✂️', title: '零失誤贅字殺手', captainTitleReward: '藍圖審判官', desc: '單場戰術任務達成 100% 準確率（S 級評級）', rewardCoins: 120, accent: '#38bdf8' },
  { id: 'nemesis_slayer', category: 'mastery', icon: '🎯', title: '宿敵終結者', captainTitleReward: '復仇清算人', desc: '成功於急件箱擊破 1 名宿敵錯題單位', rewardCoins: 150, accent: '#ff3366' },
  { id: 'boss_hunter', category: 'rpg', icon: '💀', title: '深海領主破防者', captainTitleReward: '領主獵手', desc: '首次擊潰任意戰區的守門領主 Boss', rewardCoins: 150, accent: '#a855f7' },
  { id: 'compendium_5', category: 'rpg', icon: '📖', title: '死海情報收藏家', captainTitleReward: '檔案解密師', desc: '於威脅圖鑑解鎖 5 種不同敵方單位', rewardCoins: 150, accent: '#2ecc71' },
  { id: 'bounty_detective', category: 'class', icon: '📜', title: '每週機密破案先鋒', captainTitleReward: '首席特務偵探', desc: '完成 1 次每週班別機密情報卷軸', rewardCoins: 180, accent: '#f1c40f' },
  { id: 'free_commander', category: 'mastery', icon: '🗣️', title: '自由指令指揮官', captainTitleReward: '巴別塔翻譯官', desc: '於 AI 自由指令關卡親手寫出／說出合格英文命令', rewardCoins: 150, accent: '#14b8a6' },
  { id: 'bond_skin', category: 'rpg', icon: '✨', title: '滿絆戰術夥伴', captainTitleReward: '方舟信賴艦長', desc: '將任意一位幹員信賴度提升至 Lv.3 並解鎖特典造型', rewardCoins: 160, accent: '#ec4899' },
];

export const RANK_THRESHOLDS = [
  { min: 0, level: 1, title: '候補學員', icon: '📝' },
  { min: 2500, level: 2, title: '初階幹員', icon: '🔰' },
  { min: 7500, level: 3, title: '正式幹員', icon: '⚓' },
  { min: 15000, level: 4, title: '資深幹員', icon: '🧭' },
  { min: 25000, level: 5, title: '菁英幹員', icon: '💠' },
  { min: 40000, level: 6, title: '特遣專員', icon: '🎖️' },
  { min: 60000, level: 7, title: '高級特遣專員', icon: '🔱' },
  { min: 85000, level: 8, title: '戰術大師', icon: '🎯' },
  { min: 115000, level: 9, title: '首席戰術大師', icon: '⚡' },
  { min: 150000, level: 10, title: '前線指揮官', icon: '⚔️' },
  { min: 190000, level: 11, title: '總指揮官', icon: '🦅' },
  { min: 235000, level: 12, title: '領航艦長', icon: '👑' },
  { min: 290000, level: 13, title: '傳奇探索者', icon: '🌌' },
];

export function calculateRank(exp: number): RankInfo {
  const currentExp = Number(exp) || 0;
  for (let i = RANK_THRESHOLDS.length - 1; i >= 0; i--) {
    if (currentExp >= RANK_THRESHOLDS[i].min) {
      const cur = RANK_THRESHOLDS[i];
      const nxt = RANK_THRESHOLDS[i + 1] || null;
      return {
        level: cur.level,
        title: cur.title,
        icon: cur.icon,
        minExp: cur.min,
        nextExp: nxt ? nxt.min : cur.min,
        nextTitle: nxt ? `${nxt.icon} ${nxt.title}` : 'MAX RANK',
      };
    }
  }
  return { level: 1, title: '候補學員', icon: '📝', minExp: 0, nextExp: 2500, nextTitle: '🔰 初階幹員' };
}

export function cleanAssetUrl(u?: string, fallback = ''): string {
  const s = String(u || '').trim();
  if (!s || s === '?' || s === '-' || ['none', 'n/a', 'null'].includes(s.toLowerCase())) return fallback;
  if (!s.startsWith('http') && !s.startsWith('data:')) return fallback;
  return normalizeR2Url(s);
}

export function normalizeOperator(raw: Record<string, unknown>): Operator {
  const baseImg = cleanAssetUrl(String(raw.imageUrl || raw.Image_URL || ''), OP_PLACEHOLDER);
  const factionStr = String(raw.faction || raw.Faction || '復興 (URC)');
  return {
    cardId: String(raw.cardId || raw.Card_ID || raw.id || ''),
    nameZh: String(raw.nameZh || raw.Name_ZH || raw.name || '特務幹員'),
    nameEn: String(raw.nameEn || raw.Name_EN || 'Operative'),
    rarity: (String(raw.rarity || raw.Rarity || 'R').toUpperCase() as 'SSR' | 'SR' | 'R'),
    faction: factionStr,
    factionKey: inferFactionKey(factionStr),
    role: String(raw.role || raw.Role || '戰術支援'),
    activeSkill: String(raw.activeSkill || raw.Active_Skill || '戰術解析'),
    activeCode: String(raw.activeCode || raw.Active_Code || ''),
    chargeCost: Number(raw.chargeCost || raw.Charge_Cost || 3) || 3,
    passiveSkill: String(raw.passiveSkill || raw.Passive_Skill || ''),
    passiveCode: String(raw.passiveCode || raw.Passive_Code || ''),
    leaderAura: String(raw.leaderAura || raw.Leader_Aura || ''),
    imageUrl: baseImg,
    skillImageUrl: cleanAssetUrl(String(raw.skillImageUrl || raw.Skill_Image_URL || ''), baseImg),
    skin1Url: cleanAssetUrl(String(raw.skin1Url || raw.Skin_1 || ''), ''),
    skin2Url: cleanAssetUrl(String(raw.skin2Url || raw.Skin_2 || ''), ''),
    skin3Url: cleanAssetUrl(String(raw.skin3Url || raw.Skin_3 || ''), ''),
    profile: String(raw.profile || raw.Profile || ''),
    duplicateCount: Number(raw.duplicateCount ?? raw.Duplicate_Count ?? 0) || 0,
    equippedSkin: (String(raw.equippedSkin || 'DEFAULT') as Operator['equippedSkin']),
    skinsUnlocked: Array.isArray(raw.skinsUnlocked) ? (raw.skinsUnlocked as Operator['skinsUnlocked']) : ['DEFAULT'],
    isNew: Boolean(raw.isNew),
    currentStars: Number(raw.currentStars ?? raw.duplicateCount ?? 0) || 0,
  };
}

export function getEnemyByMode(mode: SubjectMode, kind: 'minion' | 'boss', seedIndex?: number): EnemyEntry {
  const pool = ENEMY_COMPENDIUM.filter((e) => e.mode === mode && e.kind === kind);
  if (pool.length === 0) return ENEMY_COMPENDIUM[0];
  const idx = seedIndex !== undefined ? Math.abs(seedIndex) % pool.length : Math.floor(Math.random() * pool.length);
  return pool[idx];
}

export function getOperatorDisplayUrl(op: Operator | null | undefined, skinSlot?: string): string {
  if (!op) return OP_PLACEHOLDER;
  if (skinSlot === 'SKILL' && op.skillImageUrl) return op.skillImageUrl;
  if (skinSlot === 'SKIN1' && op.skin1Url) return op.skin1Url;
  if (skinSlot === 'SKIN2' && op.skin2Url) return op.skin2Url;
  if (skinSlot === 'SKIN3' && op.skin3Url) return op.skin3Url;
  return op.imageUrl || OP_PLACEHOLDER;
}
