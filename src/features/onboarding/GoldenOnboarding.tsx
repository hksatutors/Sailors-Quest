import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Coffee,
  Compass,
  Eye,
  EyeOff,
  Gift,
  Play,
  Radio,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { AmbientLightMotes } from '../../components/AmbientHudFx';
import { CombatJuiceOverlay, type HitBurstEvent } from '../../components/CombatJuiceFx';
import { AirlockShutterOverlay, CrystalTumblerSvg } from '../../components/GameProps';
import { FACTION_META, NAVIGATORS, R2_BASE } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { LevelGroup } from '../../types/game';
import { haptics } from '../../utils/haptics';

interface OnboardingPack {
  badge: string;
  welcomeSub: string;
  welcomeBody: string;
  radio: {
    channel: string;
    lineBefore: string;
    lineAfter: string;
    speechLine: string;
    audioUrl: string;
    answer: string;
    options: Array<{ word: string; pos: string }>;
    taskPrompt: string;
    wrongTip: string;
    successMsg: string;
  };
  gate: {
    words: string[];
    flawIdx: number;
    flawWord: string;
    fixText: string;
    taskPrompt: string;
    wrongApproveTip: string;
    wrongMarkTip: string;
    successMsg: string;
  };
  lounge: {
    spokenScript: string;
    audioUrl: string;
    subtitleDisplay: string;
    requiredBase: 'cyan_mint' | 'amber_roast' | 'berry_spark';
    requiredSpec: 'iced' | 'hot';
    taskPrompt: string;
    wrongTip: string;
    successMsg: string;
    defaultSubtitleOn: boolean;
  };
}

/**
 * 🎓 三學段專屬 3.0 互動教學題庫（高小 SP / 初中 JS / 高中 HS 完全分齡！）
 * - 高小 SP：溫暖鼓勵、簡單核心生字、基本過去式破綻、預設開啟輔助字幕
 * - 初中 JS：科幻戰術節奏、實用動詞、被動語態破綻、考驗中途改口陷阱
 * - 高中 HS：DSE 進階語境、高頻進階動詞、Despite of 經典失分位、反諷改口陷阱
 */
const ONBOARDING_BY_LEVEL: Record<LevelGroup, OnboardingPack> = {
  SP: {
    badge: '高小啟航班 // SP (P4–P6)',
    welcomeSub: '每日玩 3 分鐘，英文越玩越叻！',
    welcomeBody:
      '歡迎加入 N.O.A.H. 方舟！以後唔使死記硬背，每日玩 3 分鐘【無線電救隊友】、【閘口捉假幹員】同【深夜調飲品】，就可以免費儲信用點抽幹員同換中心真實禮物！',
    radio: {
      channel: 'CH-01 ALPHA // STORM RESCUE',
      lineBefore: 'Captain! Please ',
      lineAfter: ' our ship before the big storm arrives!',
      speechLine: 'Captain! Please blank our ship before the big storm arrives!',
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_SP_RADIO.mp3`,
      answer: 'protect',
      options: [
        { word: 'protect', pos: 'v. 動詞' },
        { word: 'collect', pos: 'v. 動詞' },
        { word: 'borrow', pos: 'v. 動詞' },
        { word: 'whisper', pos: 'v. 動詞' },
      ],
      taskPrompt: '點擊意思係「保護」嘅英文晶片，即刻拯救前線隊友！',
      wrongTip: '提示：大風暴要嚟喇，我哋要「保護 (protect)」飛船！再試一次！',
      successMsg: '太叻喇！護盾即時啟動，成功保護飛船！',
    },
    gate: {
      words: ['Yesterday', 'I', 'did', 'went', 'to', 'the', 'space', 'camp.'],
      flawIdx: 3,
      flawWord: 'went',
      fixText: 'Yesterday I went / did not go to the space camp.',
      taskPrompt: '試玩：先點擊／用紅筆劃過寫錯咗嘅動詞，再拍下紅色【ARREST】捉假幹員！',
      wrongApproveTip: '等等！睇真啲 "did went" —— 呢位係文法寫錯嘅假幹員，要先劃出 "went" 再按紅色 ARREST！',
      wrongMarkTip: '提提你：先點擊報告入面寫錯嘅 "went"（did 後面唔可以跟 went），再按紅色 ARREST！',
      successMsg: '眼力一流！did 後面要用原形動詞，假幹員即場被拉閘拘捕！',
    },
    lounge: {
      spokenScript: 'Hello! Give me Cryo Mint... oh wait! Change to Berry Spark, and make it iced please!',
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_SP_LOUNGE.mp3`,
      subtitleDisplay: '「Hello! Give me Cryo Mint... oh wait! Change to Berry Spark, and make it iced please!」',
      requiredBase: 'berry_spark',
      requiredSpec: 'iced',
      taskPrompt: '先按右側【聽客人點單】，留意佢中途改咗口想要邊款飲品，再揀齊基底＋冰熱上杯！',
      wrongTip: '再聽清楚後半句："oh wait! Change to Berry Spark, and make it iced!"（星雲漿果＋加冰）',
      successMsg: '好味！你成功聽出客人中途改口，調出滿分特飲！',
      defaultSubtitleOn: true,
    },
  },
  JS: {
    badge: '初中戰術部 // JS (S1–S3)',
    welcomeSub: '3 分鐘沉浸實戰，零課金抽幹員換實物獎！',
    welcomeBody:
      '2040 年「巴別塔病毒」鎖死全球語言數據。作為 N.O.A.H. 小隊艦長，你將透過每日 3–5 分鐘嘅無線電求生、閘口捉假幹員、深夜調配室與偵探懸案奪回英文，並用信用點免費招募 SSR 幹員！',
    radio: {
      channel: 'CH-01 ALPHA // STORM ALERT',
      lineBefore: 'Captain! Storm approaching— ',
      lineAfter: ' the launch bay now!',
      speechLine: 'Captain! Storm approaching! Blank the launch bay now!',
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_JS_RADIO.mp3`,
      answer: 'evacuate',
      options: [
        { word: 'evacuate', pos: 'v.' },
        { word: 'celebrate', pos: 'v.' },
        { word: 'hesitate', pos: 'v.' },
        { word: 'decorate', pos: 'v.' },
      ],
      taskPrompt: '選出意思為「撤離、疏散」的指令晶片空投前線！',
      wrongTip: '提示：暴風逼近，需要即時「撤離」發射艙（evacuate）！',
      successMsg: 'DIRECT HIT！發射艙隊員已安全撤離！',
    },
    gate: {
      words: ['The', 'hull', 'log', 'was', 'been', 'repaired', 'safely.'],
      flawIdx: 4,
      flawWord: 'been',
      fixText: 'The hull log was repaired safely.',
      taskPrompt: '用手指劃過或點擊多餘的文法破綻字，再拍下紅色【ARREST】拉閘拘捕！',
      wrongApproveTip: '警報！報告出現 "was been repaired" 破綻——先劃出多餘字 "been"，再拍紅色 ARREST！',
      wrongMarkTip: '先用紅筆點擊／劃出多餘的 "been"，再按下紅色 ARREST 印章！',
      successMsg: '破綻揭穿！過去被動式是 "was repaired"，多出的 "been" 暴露了假幹員！',
    },
    lounge: {
      spokenScript: 'Give me Cryo Mint... actually wait, switch to Amber Espresso, and make it iced please!',
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_JS_LOUNGE.mp3`,
      subtitleDisplay: '「Give me Cryo Mint... actually wait, switch to Amber Espresso, and make it iced please!」',
      requiredBase: 'amber_roast',
      requiredSpec: 'iced',
      taskPrompt: '點擊【收聽點單】留意改口陷阱，揀齊正確基底與冰熱規格再推杯！',
      wrongTip: '留意客人中途改口："actually wait, switch to Amber Espresso, and make it iced!"',
      successMsg: 'PERFECT POUR！準確識破改口陷阱，客人極度滿意！',
      defaultSubtitleOn: false,
    },
  },
  HS: {
    badge: '高中精銳組 // HS (S4–S6 DSE)',
    welcomeSub: '高壓 DSE 實戰手感・3 分鐘極速刷分！',
    welcomeBody:
      '歡迎登艦！N.O.A.H. 3.0 將 DSE 核心詞彙、高頻失分文法與聆聽語氣陷阱融入 3–5 分鐘實景任務。完成下面 30 秒極速實戰演練，即領 +150 CR 開啟你嘅第一抽！',
    radio: {
      channel: 'CH-01 ALPHA // AI CONTAINMENT',
      lineBefore: 'Strict audits were introduced to ',
      lineAfter: ' the risks of rogue algorithms.',
      speechLine: 'Strict audits were introduced to blank the risks of rogue algorithms.',
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_HS_RADIO.mp3`,
      answer: 'mitigate',
      options: [
        { word: 'mitigate', pos: 'v.' },
        { word: 'exaggerate', pos: 'v.' },
        { word: 'fabricate', pos: 'v.' },
        { word: 'hesitate', pos: 'v.' },
      ],
      taskPrompt: '空投意思為「緩解、減輕風險」的高頻核心動詞！',
      wrongTip: '提示：語境需要「緩解／減輕」風險——正確指令為 mitigate！',
      successMsg: 'SIGNAL LOCKED！精準投放 DSE 核心詞彙 mitigate！',
    },
    gate: {
      words: ['Despite', 'of', 'the', 'red', 'alert,', 'the', 'shuttle', 'launched.'],
      flawIdx: 1,
      flawWord: 'of',
      fixText: 'Despite the red alert, the shuttle launched.',
      taskPrompt: '找出 DSE 經典多餘介詞破綻，紅筆劃出後立即拍下【ARREST】！',
      wrongApproveTip: '失守警告！"Despite of" 係典型文法錯誤——先劃走多餘的 "of"，再按 ARREST！',
      wrongMarkTip: '提示："Despite" 後面不可加 "of"（要寫 Despite 或 In spite of），先點劃 "of" 再拘捕！',
      successMsg: 'IMPOSTOR CONTAINED！成功攔截 DSE 經典陷阱 "Despite of"！',
    },
    lounge: {
      spokenScript:
        "Sure, bring me a hot Berry Spark—just kidding, I'm overheating! Make it an iced Amber Espresso instead.",
      audioUrl: `${R2_BASE}/Questions/Audio/DEMO3_OB_HS_LOUNGE.mp3`,
      subtitleDisplay:
        "「Sure, bring me a hot Berry Spark—just kidding, I'm overheating! Make it an iced Amber Espresso instead.」",
      requiredBase: 'amber_roast',
      requiredSpec: 'iced',
      taskPrompt: '點擊【收聽點單】聽清語氣反轉與最終要求，配齊飲品即刻上杯！',
      wrongTip: '留意反諷轉折："just kidding, I\'m overheating! Make it an iced Amber Espresso instead."',
      successMsg: 'PERFECT POUR！完美捕捉語氣反轉與細節修正！',
      defaultSubtitleOn: false,
    },
  },
};

const MINI_LOUNGE_BASES = [
  { id: 'cyan_mint' as const, labelEn: 'Cryo Mint', labelZh: '冰藍薄荷', img: './scenes/elixir_cyan.jpg', color: '#22d3ee' },
  { id: 'amber_roast' as const, labelEn: 'Amber Espresso', labelZh: '琥珀濃萃', img: './scenes/elixir_amber.jpg', color: '#f59e0b' },
  { id: 'berry_spark' as const, labelEn: 'Nebula Tonic', labelZh: '星雲漿果', img: './scenes/elixir_berry.jpg', color: '#e879f9' },
];

/**
 * 🚀《Sailors' Quest 3.0》極速 3 步分齡實戰導覽 (GoldenOnboarding V2)
 * - 徹底告別 7 步長篇文字簡報！精簡為 60 秒內完成嘅 3 大步：
 *   Step 0：雙副官分齡簡報（SP / JS / HS 各自口吻與題庫）
 *   Step 1：30 秒三線實景連戰（生字 ➔ 文法紅筆劃字 ➔ 聆聽水晶杯；帶真實爆擊特效＋答中自動過場！）
 *   Step 2：選定駐艦幹員 ＋ 領取 +150 CR ➔ 立即於真實艦橋啟動聚光燈導覽（帶做第一抽！）
 */
export const GoldenOnboarding: React.FC = () => {
  const {
    user,
    levelGroup,
    inventory,
    setDemoLevelGroup,
    setFeaturedOperator,
    completeOnboardingV3,
    setView,
    showToast,
  } = useGameStore();

  const effectiveLevel: LevelGroup = levelGroup || 'JS';
  const pack = useMemo(() => ONBOARDING_BY_LEVEL[effectiveLevel], [effectiveLevel]);

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [trialStage, setTrialStage] = useState<0 | 1 | 2>(0); // 0=Radio, 1=Gate, 2=Lounge
  const [finishing, setFinishing] = useState(false);
  const [hitBurst, setHitBurst] = useState<HitBurstEvent | null>(null);

  // Stage 0: Radio
  const [radioDone, setRadioDone] = useState(false);

  // Stage 1: Gate (with real crimson ink slash trail!)
  const [gateMarkedIdx, setGateMarkedIdx] = useState<number | null>(null);
  const [gateDone, setGateDone] = useState(false);
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([]);
  const slashingRef = useRef(false);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Stage 2: Lounge (with real CrystalTumblerSvg & non-spoiler audio!)
  const [loungeBase, setLoungeBase] = useState<string>('');
  const [loungeSpec, setLoungeSpec] = useState<string>('');
  const [loungeListened, setLoungeListened] = useState(false);
  const [loungeShowScript, setLoungeShowScript] = useState(pack.lounge.defaultSubtitleOn);
  const [loungeDone, setLoungeDone] = useState(false);

  // Step 2: Featured operator
  const [pickedCardId, setPickedCardId] = useState(inventory[0]?.cardId || '');

  // 若背景已同步真實 Operator_Pool 替換初始 DEMO 卡，自動對齊 pickedCardId
  useEffect(() => {
    if (inventory.length > 0 && !inventory.some((o) => o.cardId === pickedCardId)) {
      setPickedCardId(inventory[0].cardId);
    }
  }, [inventory, pickedCardId]);

  useEffect(() => {
    return () => {
      audioEngine.stopVoice();
    };
  }, []);

  const isReplay = Boolean(user?.tutorialCompleted);

  const resetTrialForLevel = (nextLvl: LevelGroup) => {
    audioEngine.stopVoice();
    setDemoLevelGroup(nextLvl);
    setRadioDone(false);
    setGateMarkedIdx(null);
    setGateDone(false);
    setLoungeBase('');
    setLoungeSpec('');
    setLoungeListened(false);
    setLoungeShowScript(ONBOARDING_BY_LEVEL[nextLvl].lounge.defaultSubtitleOn);
    setLoungeDone(false);
  };

  const triggerBurst = (headline: string, coinGain: number, tone: 'cyan' | 'amber' | 'rose' = 'cyan') => {
    setHitBurst({
      id: Date.now(),
      headline,
      expGain: 60,
      coinGain,
      combo: trialStage + 1,
      tone,
    });
    setTimeout(() => setHitBurst(null), 650);
  };

  const handleRadioPick = (word: string) => {
    if (radioDone) return;
    if (word.toLowerCase() === pack.radio.answer.toLowerCase()) {
      haptics.critical();
      audioEngine.playSfx('hit_critical');
      setRadioDone(true);
      triggerBurst('DIRECT HIT!!', 40, 'cyan');
      setTimeout(() => {
        setTrialStage(1);
      }, 950);
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(pack.radio.wrongTip, true);
    }
  };

  const findWordAt = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < wordRefs.current.length; i++) {
      const el = wordRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left - 4 && clientX <= r.right + 4 && clientY >= r.top - 4 && clientY <= r.bottom + 4) {
        return i;
      }
    }
    return null;
  };

  const handleGateVerdict = (verdict: 'APPROVE' | 'ARREST') => {
    if (gateDone) return;
    if (verdict === 'APPROVE') {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(pack.gate.wrongApproveTip, true);
      return;
    }
    if (gateMarkedIdx !== pack.gate.flawIdx) {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(pack.gate.wrongMarkTip, true);
      return;
    }
    haptics.critical();
    audioEngine.playSfx('shutter_slam');
    audioEngine.playSfx('hit_critical');
    setGateDone(true);
    triggerBurst('IMPOSTOR EXPOSED!!', 50, 'rose');
    setTimeout(() => {
      setTrialStage(2);
    }, 1050);
  };

  const playRadioDemoAudio = () => {
    haptics.tap();
    audioEngine.playDirectUrl(pack.radio.audioUrl, effectiveLevel === 'SP' ? 0.94 : 1.0, undefined, () => {
      audioEngine.playWebSpeech(pack.radio.speechLine, 0.94, 'Female');
    });
  };

  const playLoungeDemoAudio = () => {
    haptics.tap();
    setLoungeListened(true);
    audioEngine.playDirectUrl(pack.lounge.audioUrl, effectiveLevel === 'SP' ? 0.94 : 1.0, undefined, () => {
      audioEngine.playWebSpeech(pack.lounge.spokenScript, effectiveLevel === 'SP' ? 0.9 : 0.96, 'Female');
    });
  };

  const handleLoungeServe = () => {
    if (loungeDone) return;
    if (loungeBase === pack.lounge.requiredBase && loungeSpec === pack.lounge.requiredSpec) {
      haptics.critical();
      audioEngine.playSfx('drink_slide');
      audioEngine.playSfx('clear');
      setLoungeDone(true);
      triggerBurst('PERFECT POUR!!', 60, 'amber');
      setTimeout(() => {
        setStep(2);
      }, 1050);
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(pack.lounge.wrongTip, true);
    }
  };

  const handleComplete = async () => {
    if (finishing) return;
    setFinishing(true);
    audioEngine.playSfx('clear');
    if (pickedCardId) {
      setFeaturedOperator(pickedCardId, 'DEFAULT');
    }
    await completeOnboardingV3();
    setFinishing(false);
  };

  const bgImage =
    step === 1
      ? trialStage === 0
        ? './scenes/radio_bridge.jpg'
        : trialStage === 1
        ? './scenes/airlock_booth.jpg'
        : './scenes/neural_lounge.jpg'
      : './scenes/radio_bridge.jpg';

  const headerTitle =
    step === 0
      ? 'N.O.A.H. 3.0 艦長啟航簡報'
      : step === 1
      ? trialStage === 0
        ? '實戰演練 1/3：無線電求生（生字）'
        : trialStage === 1
        ? '實戰演練 2/3：歸艦閘口捉假員（文法）'
        : '實戰演練 3/3：深夜調配室（聆聽）'
      : '選定看板幹員・登陸艦橋';

  const polyPoints = trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const selectedBaseObj = MINI_LOUNGE_BASES.find((b) => b.id === loungeBase);

  return (
    <div className="relative h-full w-full flex flex-col bg-[#040912] text-slate-100 overflow-hidden">
      <img
        src={bgImage}
        alt="Onboarding Backdrop"
        className="fixed inset-0 h-full w-full object-cover opacity-35 transition-opacity duration-500 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#040912]/88 via-[#050d1a]/72 to-[#03070f]/95 pointer-events-none" />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none opacity-40" />
      <AmbientLightMotes tone={step === 1 && trialStage === 2 ? 'amber' : 'cyan'} />
      <CombatJuiceOverlay burst={hitBurst} />

      {/* 精簡 3 步頂部進度列 */}
      <header className="relative z-20 shrink-0 px-4 pt-3 pb-2 safe-top max-w-xl w-full mx-auto space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-tech text-[10px] tracking-[0.22em] text-cyan-300 font-bold truncate">
              {pack.badge} · STEP {step + 1}/3
            </div>
            <h1 className="font-display text-sm sm:text-base font-black text-white tracking-wide truncate">
              {headerTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isReplay && (
              <span className="border border-amber-400/50 bg-amber-400/15 px-2 py-1 font-tech text-[10px] font-black text-amber-300">
                +150 CR
              </span>
            )}
            {step === 1 && (
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  setStep(2);
                }}
                className="border border-white/15 bg-black/55 px-2 py-1 font-tech text-[10px] text-slate-300 hover:text-white"
              >
                略過演練
              </button>
            )}
            {isReplay && (
              <button
                type="button"
                onClick={() => setView('lobby')}
                className="border border-white/20 bg-black/55 px-2.5 py-1 font-tech text-[10px] font-bold text-slate-200 hover:border-cyan-400"
              >
                返回艦橋
              </button>
            )}
          </div>
        </div>

        {/* 3 段簡潔進度條 */}
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 transition-all ${
                idx < step
                  ? 'bg-emerald-400'
                  : idx === step
                  ? 'bg-cyan-400 shadow-[0_0_10px_#00e5ff]'
                  : 'bg-white/15'
              }`}
            />
          ))}
        </div>
      </header>

      {/* 主互動舞台（使用 my-auto 安全置中，短屏手機與平板橫屏皆可完整捲動絕不裁切！） */}
      <main className="relative z-20 flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 safe-bottom max-w-xl w-full mx-auto flex flex-col">
        <div className="my-auto w-full">
        <AnimatePresence mode="wait">
          {/* ==============================================================
           * STEP 0: 雙副官分齡歡迎簡報（15 秒即入實戰）
           * ============================================================ */}
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="clip-chamfer brushed-steel border-t-4 border-cyan-400 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex -space-x-3 shrink-0">
                  <img
                    src={NAVIGATORS.lyra.img}
                    alt="Lyra"
                    className="w-14 h-14 object-cover object-top border-2 border-amber-400 bg-slate-950"
                  />
                  <img
                    src={NAVIGATORS.kael.img}
                    alt="Kael"
                    className="w-14 h-14 object-cover object-top border-2 border-cyan-400 bg-slate-950"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                    LYRA &amp; KAEL // {effectiveLevel} BRIEFING
                  </div>
                  <h2 className="text-lg font-black text-white leading-tight">
                    歡迎登艦，{user?.name || '艦長'}！
                  </h2>
                  <p className="text-[11px] text-cyan-200 font-bold mt-0.5">{pack.welcomeSub}</p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{pack.welcomeBody}</p>

              {/* 訪客可即場切換 SP / JS / HS 體驗對應分齡教學題目 */}
              {user?.isGuest && (
                <div className="bg-black/45 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                  <span className="font-tech text-[10px] text-slate-300 font-bold">體驗學段難度：</span>
                  <div className="flex gap-1.5">
                    {(['SP', 'JS', 'HS'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => resetTrialForLevel(lvl)}
                        className={`px-2.5 py-1 font-tech text-[10px] font-black border transition ${
                          effectiveLevel === lvl
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-300 hover:border-cyan-400/50'
                        }`}
                      >
                        {lvl === 'SP' ? '高小 SP' : lvl === 'JS' ? '初中 JS' : '高中 HS'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: Zap, label: '每日 3 分鐘', desc: '打 1 關即保連勝', color: 'text-emerald-300 border-emerald-400/45' },
                  { Icon: Compass, label: '30 秒即上手', desc: '邊玩邊學唔使背字', color: 'text-cyan-300 border-cyan-400/45' },
                  { Icon: Gift, label: '完訓送 +150 CR', desc: '即刻免費第一抽！', color: 'text-amber-300 border-amber-400/45' },
                ].map((p) => (
                  <div key={p.label} className={`bg-black/50 border-l-2 p-2.5 space-y-1 ${p.color}`}>
                    <p.Icon className="w-4 h-4" />
                    <div className="text-xs font-black text-white">{p.label}</div>
                    <div className="text-[10px] text-slate-300 leading-snug">{p.desc}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  audioEngine.playSfx('boss_alarm');
                  setStep(1);
                }}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 py-3.5 font-display text-xs sm:text-sm font-black tracking-[0.18em] text-slate-950 flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                開始 30 秒實戰演練 <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 1: 30 秒三線連戰實戰試玩（SP / JS / HS 各自專屬題目＋自動過場！）
           * ============================================================ */}
          {step === 1 && (
            <motion.div
              key={`trial_${trialStage}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-3"
            >
              {/* 3 站演練膠囊進度 */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { idx: 0, label: '① 生字無線電', Icon: Radio, done: radioDone },
                  { idx: 1, label: '② 文法捉假員', Icon: ShieldAlert, done: gateDone },
                  { idx: 2, label: '③ 聆聽調配室', Icon: Coffee, done: loungeDone },
                ].map((st) => (
                  <button
                    key={st.idx}
                    type="button"
                    onClick={() => setTrialStage(st.idx as 0 | 1 | 2)}
                    className={`px-2 py-1.5 border font-tech text-[10px] font-black flex items-center justify-center gap-1 transition ${
                      st.done
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300'
                        : trialStage === st.idx
                        ? 'border-cyan-400 bg-cyan-400/20 text-white'
                        : 'border-white/10 bg-black/50 text-slate-400'
                    }`}
                  >
                    {st.done ? <Check className="w-3 h-3" /> : <st.Icon className="w-3 h-3" />}
                    <span className="truncate">{st.label}</span>
                  </button>
                ))}
              </div>

              {/* --- 演練 1/3：生字無線電 --- */}
              {trialStage === 0 && (
                <div className="clip-chamfer brushed-steel border-t-4 border-cyan-400 p-4 space-y-3.5 shadow-2xl">
                  <div
                    className={`border-l-4 p-3.5 transition ${
                      radioDone ? 'border-emerald-400 bg-emerald-950/55' : 'border-rose-500 bg-black/65'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-tech text-[10px] font-black text-rose-300">
                        {pack.radio.channel}
                      </span>
                      <button
                        type="button"
                        onClick={playRadioDemoAudio}
                        className="text-cyan-300 hover:text-white p-1"
                        aria-label="Play radio line"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className={`${effectiveLevel === 'SP' ? 'text-base' : 'text-sm sm:text-base'} font-bold text-white leading-relaxed`}>
                      &ldquo;{pack.radio.lineBefore}
                      <span
                        className={`inline-block px-2 py-0.5 border-b-2 font-display text-xs ${
                          radioDone
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                            : 'border-cyan-400 bg-cyan-400/15 text-cyan-200 animate-pulse'
                        }`}
                      >
                        {radioDone ? pack.radio.answer.toUpperCase() : '________'}
                      </span>
                      {pack.radio.lineAfter}&rdquo;
                    </p>
                    <div className="text-[11px] text-amber-200/95 font-bold mt-1.5">
                      {radioDone ? `✅ ${pack.radio.successMsg}` : `👆 ${pack.radio.taskPrompt}`}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {pack.radio.options.map((c, idx) => (
                      <button
                        key={c.word}
                        type="button"
                        disabled={radioDone}
                        onClick={() => handleRadioPick(c.word)}
                        className={`border-t-2 px-3 py-3 text-left transition active:scale-95 ${
                          radioDone && c.word === pack.radio.answer
                            ? 'border-emerald-400 bg-emerald-500/25 text-white'
                            : 'border-cyan-400/75 bg-black/60 hover:border-amber-400 text-white'
                        }`}
                      >
                        <div className="font-tech text-[9px] text-slate-400">CMD-0{idx + 1}</div>
                        <div className="font-display text-sm sm:text-base font-black">{c.word}</div>
                        <div className="font-tech text-[10px] text-cyan-300">{c.pos}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* --- 演練 2/3：文法閘口捉假員（支援真正紅筆橫劃！） --- */}
              {trialStage === 1 && (
                <div className="relative clip-chamfer brushed-steel border-t-4 border-sky-400 p-4 space-y-3.5 shadow-2xl overflow-hidden">
                  <AirlockShutterOverlay closed={gateDone} label="IMPOSTOR CONTAINED" />

                  <div className="paper-dossier-surface text-[#1c1917] p-3.5 border border-[#c8bca6] space-y-2 relative">
                    <div className="flex items-center justify-between border-b border-[#1c1917]/20 pb-1 font-tech text-[9px] font-black text-[#57534e]">
                      <span>VISITOR REPORT // 紅筆劃出或點擊錯字</span>
                      {gateMarkedIdx !== null && !gateDone && (
                        <span className="text-rose-700">已標記：{pack.gate.words[gateMarkedIdx]}</span>
                      )}
                    </div>

                    <div
                      ref={paperRef}
                      onPointerDown={(e) => {
                        if (gateDone) return;
                        const box = paperRef.current?.getBoundingClientRect();
                        if (!box) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        slashingRef.current = true;
                        setTrail([{ x: e.clientX - box.left, y: e.clientY - box.top }]);
                        const hit = findWordAt(e.clientX, e.clientY);
                        if (hit !== null) {
                          haptics.tap();
                          setGateMarkedIdx(hit);
                        }
                      }}
                      onPointerMove={(e) => {
                        if (!slashingRef.current || gateDone) return;
                        const box = paperRef.current?.getBoundingClientRect();
                        if (!box) return;
                        setTrail((prev) => [...prev.slice(-14), { x: e.clientX - box.left, y: e.clientY - box.top }]);
                        const hit = findWordAt(e.clientX, e.clientY);
                        if (hit !== null && hit !== gateMarkedIdx) {
                          haptics.tap();
                          setGateMarkedIdx(hit);
                        }
                      }}
                      onPointerUp={() => {
                        slashingRef.current = false;
                        setTimeout(() => setTrail([]), 220);
                      }}
                      className="relative select-none touch-none py-1.5"
                    >
                      <div className="flex flex-wrap gap-1.5 relative z-10">
                        {pack.gate.words.map((w, i) => {
                          const marked = gateMarkedIdx === i;
                          return (
                            <button
                              key={i}
                              ref={(el) => {
                                wordRefs.current[i] = el;
                              }}
                              type="button"
                              disabled={gateDone}
                              className={`px-2 py-1 font-dossier ${
                                effectiveLevel === 'SP' ? 'text-lg' : 'text-base'
                              } font-bold transition ${
                                gateDone && i === pack.gate.flawIdx
                                  ? 'bg-rose-200 text-rose-800 line-through decoration-2'
                                  : marked
                                  ? 'bg-rose-200/85 text-rose-900 ring-2 ring-rose-600 -rotate-1'
                                  : 'text-[#1c1917] hover:bg-amber-900/10'
                              }`}
                            >
                              {w}
                            </button>
                          );
                        })}
                      </div>
                      {trail.length > 1 && (
                        <svg className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible">
                          <polyline points={polyPoints} fill="none" stroke="rgba(190,18,60,0.35)" strokeWidth="10" strokeLinecap="round" />
                          <polyline points={polyPoints} fill="none" stroke="#be123c" strokeWidth="3.5" strokeLinecap="round" />
                        </svg>
                      )}
                    </div>

                    <div className="text-[11px] text-[#44403c] font-bold">
                      {gateDone ? `✅ ${pack.gate.successMsg}` : `✏️ ${pack.gate.taskPrompt}`}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={gateDone}
                      onClick={() => handleGateVerdict('APPROVE')}
                      className="border-2 border-emerald-400/70 bg-emerald-950/50 py-2.5 font-display text-xs font-black text-emerald-300 disabled:opacity-35"
                    >
                      APPROVE // 放行
                    </button>
                    <button
                      type="button"
                      disabled={gateDone}
                      onClick={() => handleGateVerdict('ARREST')}
                      className={`border-2 py-2.5 font-display text-xs font-black text-white transition ${
                        gateMarkedIdx === pack.gate.flawIdx && !gateDone
                          ? 'border-amber-300 bg-rose-600 shadow-[0_0_20px_rgba(244,63,94,0.65)] animate-pulse'
                          : 'border-rose-500 bg-rose-700/85 hover:bg-rose-600'
                      }`}
                    >
                      {gateDone ? 'IMPOSTOR CAPTURED ✓' : 'ARREST // 拘捕假幹員'}
                    </button>
                  </div>
                </div>
              )}

              {/* --- 演練 3/3：深夜調配室（零答案劇透＋真實水晶杯注液！） --- */}
              {trialStage === 2 && (
                <div className="clip-chamfer brushed-steel border-t-4 border-amber-400 p-4 space-y-3 shadow-2xl">
                  <div className="bg-black/70 border-l-4 border-amber-400 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-tech text-[10px] text-amber-300 font-black">
                        GUEST ORDER // 留意改口陷阱
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={playLoungeDemoAudio}
                          className={`border px-2.5 py-1 font-tech text-[10px] font-black flex items-center gap-1 transition ${
                            !loungeListened
                              ? 'border-amber-300 bg-amber-400 text-slate-950 animate-pulse'
                              : 'border-amber-400/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                          }`}
                        >
                          <Play className="w-3 h-3" /> {loungeListened ? '重播點單' : '點此收聽點單'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoungeShowScript((v) => !v)}
                          className="border border-white/20 bg-black/50 p-1 text-slate-300 hover:text-white"
                          title="顯示／隱藏字幕"
                        >
                          {loungeShowScript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {loungeShowScript ? (
                      <p className="text-xs text-amber-50 leading-relaxed">{pack.lounge.subtitleDisplay}</p>
                    ) : (
                      <p className="text-[11px] text-amber-200/80">
                        🎧 按右上角「點此收聽點單」聆聽客人語音（需要輔助可按眼睛開字幕）
                      </p>
                    )}
                    <div className="text-[11px] text-cyan-200 font-bold">
                      {loungeDone ? `✅ ${pack.lounge.successMsg}` : pack.lounge.taskPrompt}
                    </div>
                  </div>

                  {/* 左水晶杯 ＋ 右基底與冰熱 */}
                  <div className="flex items-center gap-3">
                    <div className="shrink-0">
                      <CrystalTumblerSvg
                        baseColor={selectedBaseObj?.color}
                        effectColor={loungeSpec ? '#fbbf24' : undefined}
                        hasIce={loungeSpec === 'iced'}
                        isHot={loungeSpec === 'hot'}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        {MINI_LOUNGE_BASES.map((b) => {
                          const picked = loungeBase === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              disabled={loungeDone}
                              onClick={() => {
                                audioEngine.playSfx('pour_liquid');
                                setLoungeBase(b.id);
                              }}
                              className={`border-2 bg-black/75 overflow-hidden text-left transition ${
                                picked ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)]' : 'border-white/15'
                              }`}
                            >
                              <img src={b.img} alt={b.labelEn} className="w-full h-12 object-cover" />
                              <div className="p-1">
                                <div className="text-[9px] font-black text-white truncate">{b.labelEn}</div>
                                {effectiveLevel === 'SP' && (
                                  <div className="text-[8px] text-amber-200/75 truncate">{b.labelZh}</div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'iced', label: 'ICED // 加冰' },
                          { id: 'hot', label: 'HOT // 熱飲' },
                        ].map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            disabled={loungeDone}
                            onClick={() => {
                              audioEngine.playSfx(sp.id === 'iced' ? 'ice_clink' : 'pour_liquid');
                              setLoungeSpec(sp.id);
                            }}
                            className={`py-2 px-2 border font-tech text-[11px] font-bold flex items-center justify-center gap-1 ${
                              loungeSpec === sp.id
                                ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                                : 'border-white/15 bg-black/50 text-slate-300'
                            }`}
                          >
                            <Snowflake className="w-3 h-3" /> {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={loungeDone || !loungeBase || !loungeSpec}
                    onClick={handleLoungeServe}
                    className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-2.5 font-display text-xs font-black tracking-[0.2em] text-slate-950 disabled:opacity-40"
                  >
                    {loungeDone ? 'PERFECT POUR // 完成演練 ✓' : 'SERVE DRINK // 推杯上飲品'}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 2: 選定駐艦幹員 ＋ 領取 +150 CR 進入真實艦橋聚光燈導覽
           * ============================================================ */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="clip-chamfer brushed-steel border-t-4 border-amber-400 p-5 space-y-4 shadow-2xl"
            >
              <div>
                <div className="flex items-center gap-1.5 font-tech text-[10px] tracking-[0.22em] text-amber-300 font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> READY TO DEPLOY // FEATURED OPERATOR
                </div>
                <h2 className="text-lg font-black text-white mt-0.5">
                  演練通關！揀一位看板幹員駐守艦橋
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  入到艦橋後我哋會直接帶你用剛拎嘅 <strong className="text-amber-300">+150 CR</strong> 去體驗第一次 3D 翻牌招募！
                </p>
              </div>

              {inventory.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {inventory.slice(0, 6).map((op) => {
                    const active = pickedCardId === op.cardId;
                    return (
                      <button
                        key={op.cardId}
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setPickedCardId(op.cardId);
                        }}
                        className={`relative border p-2 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                            : 'border-white/15 bg-black/55 hover:border-cyan-400/50'
                        }`}
                      >
                        <img
                          src={op.imageUrl}
                          alt={op.nameZh}
                          className="w-full h-24 object-cover object-top bg-slate-950 mb-1.5"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-white truncate">{op.nameZh}</span>
                          {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                        </div>
                        <div className="font-tech text-[9px] text-cyan-300 truncate">
                          {FACTION_META[op.factionKey]?.shortEn || op.faction}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-black/50 border border-white/10 p-4 flex items-center gap-3">
                  <img
                    src={NAVIGATORS.lyra.img}
                    alt="Lyra"
                    className="w-12 h-12 object-cover object-top border border-amber-400"
                  />
                  <div className="text-xs text-slate-200">
                    進駐艦橋後立即帶你前往「招募終端」進行第一抽！
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={finishing}
                onClick={handleComplete}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 py-3.5 font-display text-xs sm:text-sm font-black tracking-[0.16em] text-slate-950 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {finishing
                  ? 'SAVING TO N.O.A.H. DATABASE...'
                  : isReplay
                  ? '重溫完成・返回 N.O.A.H. 艦橋'
                  : '領取 +150 CR 並進駐艦橋 ➔'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </main>
    </div>
  );
};
