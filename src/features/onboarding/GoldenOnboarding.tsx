import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Coffee,
  Compass,
  Gift,
  Headphones,
  Radio,
  ScrollText,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Store,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { AmbientLightMotes } from '../../components/AmbientHudFx';
import { FACTION_META, NAVIGATORS } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import { haptics } from '../../utils/haptics';

const TOTAL_STEPS = 7;

const STEP_META = [
  { code: '01 // WELCOME', title: 'N.O.A.H. 3.0 艦長入職簡報', bg: './scenes/radio_bridge.jpg' },
  { code: '02 // VOCAB', title: '實戰體驗①：無線電求生', bg: './scenes/radio_bridge.jpg' },
  { code: '03 // GRAMMAR', title: '實戰體驗②：歸艦閘口捉假員', bg: './scenes/airlock_booth.jpg' },
  { code: '04 // LISTENING', title: '實戰體驗③：深夜神經調配室', bg: './scenes/neural_lounge.jpg' },
  { code: '05 // EXPEDITION', title: '兩大冒險：死海星圖與每週懸案', bg: './scenes/crime_scene_starport.jpg' },
  { code: '06 // ARK DECK', title: '艦橋六大設施與日常養成', bg: './scenes/radio_bridge.jpg' },
  { code: '07 // READY', title: '選定駐艦幹員・領取導覽補給', bg: './scenes/radio_bridge.jpg' },
] as const;

const MINI_LOUNGE_BASES = [
  { id: 'cyan_mint', labelEn: 'Cryo Mint', labelZh: '冰藍薄荷', img: './scenes/elixir_cyan.jpg', color: '#22d3ee' },
  { id: 'amber_roast', labelEn: 'Amber Espresso', labelZh: '琥珀濃萃', img: './scenes/elixir_amber.jpg', color: '#f59e0b' },
  { id: 'berry_spark', labelEn: 'Nebula Tonic', labelZh: '星雲漿果', img: './scenes/elixir_berry.jpg', color: '#e879f9' },
];

/**
 * 🚀《Sailors' Quest 3.0》全功能互動新手／升級導覽 (GoldenOnboarding)
 * - 凡於 User_DB Player_Data.Tutorial_V3_Done 未標記為 TRUE 之所有新舊玩家，登入時自動啟動
 * - 7 步互動式體驗涵蓋：三大 3.0 實景玩法試玩（無線電／閘口／調配室）＋ 星圖 Roguelite ＋ 每週偵探懸案 ＋ 艦橋全部功能
 * - 完成後自動寫入 User_DB Tutorial_V3_Done = TRUE 並派發一次性 +150 CR 補給
 */
export const GoldenOnboarding: React.FC = () => {
  const {
    user,
    inventory,
    setFeaturedOperator,
    completeOnboardingV3,
    setView,
    showToast,
  } = useGameStore();

  const [step, setStep] = useState(0);
  const [finishing, setFinishing] = useState(false);

  // Step 1: Radio Ops mini-trial
  const [radioDone, setRadioDone] = useState(false);

  // Step 2: Gate Inspector mini-trial
  const [gateMarkedIdx, setGateMarkedIdx] = useState<number | null>(null);
  const [gateDone, setGateDone] = useState(false);
  const gateWords = ['The', 'hull', 'log', 'was', 'been', 'repaired', 'safely.'];

  // Step 3: Neural Lounge mini-trial
  const [loungeBase, setLoungeBase] = useState<string>('');
  const [loungeSpec, setLoungeSpec] = useState<string>('');
  const [loungeDone, setLoungeDone] = useState(false);

  // Step 6: Featured operator pick
  const [pickedCardId, setPickedCardId] = useState(inventory[0]?.cardId || '');

  const isReplay = Boolean(user?.tutorialCompleted);
  const curMeta = STEP_META[step];

  const goNext = () => {
    haptics.tap();
    audioEngine.playSfx('ui_tab');
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  };

  const goPrev = () => {
    haptics.tap();
    audioEngine.playSfx('ui_tab');
    setStep((s) => Math.max(0, s - 1));
  };

  const handleRadioPick = (word: string) => {
    if (radioDone) return;
    if (word === 'evacuate') {
      haptics.critical();
      audioEngine.playSfx('hit_critical');
      setRadioDone(true);
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast('提示：暴風逼近，需要叫隊員「撤離」發射艙（evacuate）！', true);
    }
  };

  const handleGateVerdict = (verdict: 'APPROVE' | 'ARREST') => {
    if (gateDone) return;
    if (verdict === 'APPROVE') {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast('留意報告入面嘅 "was been repaired" —— 呢位係文法露出馬腳嘅假幹員，要先劃出 been 再拘捕！', true);
      return;
    }
    if (gateMarkedIdx !== 4) {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast('先點擊報告入面多餘嘅文法破綻字 "been"，再拍下紅色 ARREST 印章！', true);
      return;
    }
    haptics.critical();
    audioEngine.playSfx('shutter_slam');
    audioEngine.playSfx('hit_critical');
    setGateDone(true);
  };

  const playLoungeDemoAudio = () => {
    audioEngine.playWebSpeech(
      'Give me Cryo Mint... actually wait, switch to Amber Espresso, and make it iced please!',
      0.95,
      'Female'
    );
  };

  const handleLoungeServe = () => {
    if (loungeDone) return;
    if (loungeBase === 'amber_roast' && loungeSpec === 'iced') {
      haptics.critical();
      audioEngine.playSfx('drink_slide');
      audioEngine.playSfx('clear');
      setLoungeDone(true);
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast('留意客人中途改口："actually wait, switch to Amber Espresso, and make it iced!"', true);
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

  return (
    <div className="relative h-full w-full flex flex-col bg-[#040912] text-slate-100 overflow-hidden">
      {/* 動態對應每個關卡教學的實景手繪背景 */}
      <img
        src={curMeta.bg}
        alt="Tutorial Backdrop"
        className="fixed inset-0 h-full w-full object-cover opacity-35 transition-opacity duration-500 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#040912]/90 via-[#050d1a]/75 to-[#03070f]/95 pointer-events-none" />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none opacity-45" />
      <AmbientLightMotes tone={step === 3 ? 'amber' : 'cyan'} />

      {/* 頂部進度條與步驟指標 */}
      <header className="relative z-20 px-4 pt-3 pb-2 safe-top max-w-2xl w-full mx-auto space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-tech text-[10px] tracking-[0.24em] text-cyan-300 font-bold">
              {curMeta.code} · STEP {step + 1}/{TOTAL_STEPS}
            </div>
            <h1 className="font-display text-sm sm:text-base font-black text-white tracking-wide">
              {curMeta.title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            {!isReplay && (
              <span className="border border-amber-400/50 bg-amber-400/15 px-2 py-1 font-tech text-[10px] font-black text-amber-300">
                完成送 +150 CR
              </span>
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

        {/* 7 格分段進度條 */}
        <div className="grid grid-cols-7 gap-1.5">
          {STEP_META.map((m, idx) => (
            <button
              key={m.code}
              type="button"
              onClick={() => {
                if (isReplay || idx <= step) setStep(idx);
              }}
              className={`h-1.5 transition-all ${
                idx < step
                  ? 'bg-emerald-400'
                  : idx === step
                  ? 'bg-cyan-400 shadow-[0_0_10px_#00e5ff]'
                  : 'bg-white/15'
              }`}
              aria-label={`Step ${idx + 1}`}
            />
          ))}
        </div>
      </header>

      {/* 主互動內容區 */}
      <main className="relative z-20 flex-1 overflow-y-auto px-4 py-2 max-w-2xl w-full mx-auto flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* ==============================================================
           * STEP 0: 歡迎簡報 & 3.0 核心循環
           * ============================================================ */}
          {step === 0 && (
            <motion.div
              key="s0"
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
                <div>
                  <div className="font-tech text-[10px] tracking-[0.22em] text-amber-300 font-bold">
                    DUAL ADJUTANTS // LYRA &amp; KAEL
                  </div>
                  <h2 className="text-lg font-black text-white">
                    歡迎登艦，{user?.name || '艦長'}！
                  </h2>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                2040 年「巴別塔病毒」鎖死咗全球語言數據。作為 <strong className="text-cyan-300">N.O.A.H. 小隊艦長</strong>，你唔再係做沉悶練習題——而係透過 <strong className="text-amber-300">每日 3–5 分鐘</strong> 嘅沉浸式執勤、遠征同偵探破案，奪回失落英文並免費賺信用點抽幹員、換中心真實獎品！
              </p>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: Zap, label: '每日 3 分鐘', desc: '值班拎紅印保連勝', color: 'text-emerald-300 border-emerald-400/40' },
                  { Icon: Compass, label: '四大新玩法', desc: '生字・文法・聆聽・懸案', color: 'text-cyan-300 border-cyan-400/40' },
                  { Icon: Gift, label: '零課金養成', desc: '抽 SSR 幹員＋換實物獎', color: 'text-amber-300 border-amber-400/40' },
                ].map((p) => (
                  <div key={p.label} className={`bg-black/50 border-l-2 p-2.5 space-y-1 ${p.color}`}>
                    <p.Icon className="w-4 h-4" />
                    <div className="text-xs font-black text-white">{p.label}</div>
                    <div className="text-[10px] text-slate-300 leading-snug">{p.desc}</div>
                  </div>
                ))}
              </div>

              <div className="bg-amber-400/10 border border-amber-400/40 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-amber-100 font-bold">
                  跟住完成下面 3 場 10 秒迷你實戰＋全設施導覽，即可領取導覽補給：
                </span>
                <span className="font-display text-sm font-black text-amber-300 shrink-0">
                  {isReplay ? 'REPLAY' : '+150 CR'}
                </span>
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 1: 生字 — 無線電求生 (Radio Ops) 互動試玩
           * ============================================================ */}
          {step === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              className="clip-chamfer brushed-steel border-t-4 border-cyan-400 p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-cyan-400" />
                  <span className="font-tech text-[10px] tracking-[0.2em] text-cyan-300 font-bold">
                    VOCAB MODE // LIVE RADIO SURVIVAL
                  </span>
                </div>
                <span className="font-tech text-[10px] text-amber-300">生字模式試玩</span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                開戰前可先預聽生字發音；作戰時前線隊員會打急電求助，<strong>點擊或拖曳下方正確生字晶片</strong>即刻空投指令！Boss 戰仲會同時開啟 3 條頻道搶救！
              </p>

              {/* 模擬前線求救對話框 */}
              <div
                className={`border-l-4 p-3.5 transition ${
                  radioDone ? 'border-emerald-400 bg-emerald-950/50' : 'border-rose-500 bg-black/65'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-tech text-[10px] font-black text-rose-300">
                    CH-01 ALPHA // STORM ALERT
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      audioEngine.playWebSpeech('Captain! Storm approaching! Blank the launch bay now!', 0.96, 'Female')
                    }
                    className="text-cyan-300 hover:text-white"
                    aria-label="Play radio line"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm sm:text-base font-bold text-white leading-relaxed">
                  &ldquo;Captain! Storm approaching—{' '}
                  <span
                    className={`inline-block px-2 py-0.5 border-b-2 font-display text-xs ${
                      radioDone
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                    }`}
                  >
                    {radioDone ? 'EVACUATE' : '________'}
                  </span>{' '}
                  the launch bay now!&rdquo;
                </p>
                <div className="text-[11px] text-slate-300 mt-1">
                  {radioDone
                    ? '前線收到指令！發射艙隊員已安全撤離！（點右下「下一步」繼續）'
                    : '任務：揀出意思係「撤離、疏散」嘅英文指令晶片！'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { word: 'evacuate', pos: 'v.' },
                  { word: 'celebrate', pos: 'v.' },
                  { word: 'hesitate', pos: 'v.' },
                  { word: 'decorate', pos: 'v.' },
                ].map((c, idx) => (
                  <button
                    key={c.word}
                    type="button"
                    disabled={radioDone}
                    onClick={() => handleRadioPick(c.word)}
                    className={`border-t-2 px-3 py-2.5 text-left transition active:scale-95 ${
                      radioDone && c.word === 'evacuate'
                        ? 'border-emerald-400 bg-emerald-500/20 text-white'
                        : 'border-cyan-400/70 bg-black/55 hover:border-amber-400 text-white'
                    }`}
                  >
                    <div className="font-tech text-[9px] text-slate-400">CMD-0{idx + 1}</div>
                    <div className="font-display text-sm font-black">{c.word}</div>
                    <div className="font-tech text-[10px] text-cyan-300">{c.pos}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 2: 文法 — 歸艦閘口審查 (Gate Inspector) 互動試玩
           * ============================================================ */}
          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              className="clip-chamfer brushed-steel border-t-4 border-sky-400 p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-sky-400" />
                  <span className="font-tech text-[10px] tracking-[0.2em] text-sky-300 font-bold">
                    GRAMMAR MODE // AIRLOCK CHECKPOINT
                  </span>
                </div>
                <span className="font-tech text-[10px] text-amber-300">文法捉假幹員試玩</span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                巴別塔病毒會偽裝成歸艦幹員混入方舟！核對佢哋嘅英文報告：<strong>無文法錯誤就蓋綠色 APPROVE 放行</strong>；若發現破綻，<strong>先用紅筆點擊／劃出錯誤字，再蓋紅色 ARREST 拉閘拘捕</strong>！
              </p>

              {/* 實體米色報告紙 */}
              <div className="paper-dossier-surface text-[#1c1917] p-3.5 border border-[#c8bca6] space-y-2">
                <div className="flex items-center justify-between border-b border-[#1c1917]/20 pb-1 font-tech text-[9px] font-black text-[#57534e]">
                  <span>VISITOR REPORT #OP-404 // TAP GRAMMAR FLAW</span>
                  {gateDone && <span className="text-rose-700">IMPOSTOR EXPOSED!</span>}
                </div>
                <div className="flex flex-wrap gap-1.5 py-1">
                  {gateWords.map((w, i) => {
                    const marked = gateMarkedIdx === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={gateDone}
                        onClick={() => {
                          haptics.tap();
                          setGateMarkedIdx(i);
                        }}
                        className={`px-2 py-1 font-dossier text-base font-bold transition ${
                          gateDone && i === 4
                            ? 'bg-rose-200 text-rose-800 line-through decoration-2'
                            : marked
                            ? 'bg-rose-200/80 text-rose-800 ring-2 ring-rose-600'
                            : 'text-[#1c1917] hover:bg-amber-900/10'
                        }`}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[11px] text-[#57534e]">
                  {gateDone
                    ? '完美捉到破綻！過去被動式係 "was repaired"，多出嘅 "been" 暴露咗假幹員身份！'
                    : '試玩任務：先點擊多餘嘅文法錯誤字，再拍下下方紅色 ARREST 印章！'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={gateDone}
                  onClick={() => handleGateVerdict('APPROVE')}
                  className="border-2 border-emerald-400/70 bg-emerald-950/50 py-2.5 font-display text-xs font-black text-emerald-300 disabled:opacity-35"
                >
                  APPROVE // 放行真幹員
                </button>
                <button
                  type="button"
                  disabled={gateDone}
                  onClick={() => handleGateVerdict('ARREST')}
                  className="border-2 border-rose-500 bg-rose-700/85 hover:bg-rose-600 py-2.5 font-display text-xs font-black text-white disabled:opacity-50"
                >
                  {gateDone ? 'IMPOSTOR CAPTURED ✓' : 'ARREST // 拘捕假幹員'}
                </button>
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 3: 聆聽 — 深夜神經調配室 (Neural Lounge) 互動試玩
           * ============================================================ */}
          {step === 3 && (
            <motion.div
              key="s3"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              className="clip-chamfer brushed-steel border-t-4 border-amber-400 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4 text-amber-400" />
                  <span className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                    LISTENING MODE // NEURAL LOUNGE BAR
                  </span>
                </div>
                <span className="font-tech text-[10px] text-cyan-300">聆聽調配試玩</span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                聽清楚客人點單對話（特別留意 <strong>改口陷阱</strong> 同 <strong>語氣線索</strong>！），配齊基底、效果同冷熱規格後上杯。正式模式仲支援 <strong>0.82x 慢速重播</strong> 同 <strong>切換字幕</strong>！
              </p>

              {/* 模擬點單對話 */}
              <div className="bg-black/65 border-l-4 border-amber-400 p-3 flex items-start justify-between gap-2">
                <div className="text-xs text-amber-50 leading-relaxed">
                  <span className="font-tech text-[9px] text-amber-400 block mb-0.5">GUEST ORDER // SELF-CORRECTION TRAP</span>
                  &ldquo;Give me Cryo Mint... actually wait, switch to <strong className="text-amber-300">Amber Espresso</strong>, and make it <strong className="text-cyan-300">ICED</strong> please!&rdquo;
                </div>
                <button
                  type="button"
                  onClick={playLoungeDemoAudio}
                  className="shrink-0 border border-amber-400/60 bg-amber-400/15 px-2.5 py-1.5 font-tech text-[10px] font-black text-amber-200 flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> 試聽
                </button>
              </div>

              {/* 3 張手繪原畫基底瓶 */}
              <div className="grid grid-cols-3 gap-2">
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
                      className={`border-2 bg-black/70 overflow-hidden text-left transition ${
                        picked ? 'border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.45)]' : 'border-white/15'
                      }`}
                    >
                      <img src={b.img} alt={b.labelEn} className="w-full h-16 object-cover" />
                      <div className="p-1.5">
                        <div className="text-[10px] font-black text-white truncate">{b.labelEn}</div>
                        <div className="text-[9px] text-amber-200/75">{b.labelZh}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 冷熱規格 */}
              <div className="grid grid-cols-2 gap-2">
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
                    className={`py-2 px-3 border font-tech text-xs font-bold flex items-center justify-center gap-1.5 ${
                      loungeSpec === sp.id
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-white/15 bg-black/50 text-slate-300'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5" /> {sp.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loungeDone || !loungeBase || !loungeSpec}
                onClick={handleLoungeServe}
                className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-2.5 font-display text-xs font-black tracking-[0.2em] text-slate-950 disabled:opacity-40"
              >
                {loungeDone ? 'PERFECT POUR // 客人滿意 ✓' : 'SERVE DRINK // 推杯上飲品'}
              </button>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 4: 死海 Roguelite 星圖 ＋ 每週重案組懸案
           * ============================================================ */}
          {step === 4 && (
            <motion.div
              key="s4"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              className="space-y-3"
            >
              <div className="clip-chamfer brushed-steel border-l-4 border-cyan-400 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-display text-sm font-black text-white">
                    <Compass className="w-4 h-4 text-cyan-400" /> 死海探索星圖（Roguelite 分岔遠征）
                  </div>
                  <span className="font-tech text-[9px] text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5">
                    高自由度推圖
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  每個班級單元都是一張分岔星圖！你可以自由揀路線：挑戰 <strong>三科關卡、補給站、精英戰、10 種有獎有風險嘅隨機事件</strong>，每過一關仲可以揀 <strong>戰術遺物</strong> 疊加獎金倍率！
                </p>
                <div className="bg-black/50 border border-cyan-400/25 px-3 py-2 text-[11px] text-cyan-200">
                  <strong>關鍵策略：</strong>覺得艦體血量緊張時，可以隨時按 <strong>「見好即收撤離」</strong> 穩陣袋走累積遠征獎金；夠膽衝到底打贏領主 Boss 就拎爆倍率大獎！
                </div>
              </div>

              <div className="clip-chamfer brushed-steel border-l-4 border-amber-400 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-display text-sm font-black text-white">
                    <ScrollText className="w-4 h-4 text-amber-400" /> 每週重案組懸案（逢週一 00:00 重置）
                  </div>
                  <span className="font-tech text-[9px] text-amber-300 border border-amber-400/40 px-1.5 py-0.5">
                    全班協作大獎
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  每週限定一次嘅三幕式偵探微懸案：
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { n: 'ACT 01', t: '案發現場搜證', d: '點擊現場拾取生字證物' },
                    { n: 'ACT 02', t: '修復黑盒日誌', d: '紅筆劃除贅字與填詞' },
                    { n: 'ACT 03', t: '拍案 OBJECTION!', d: '搵出矛盾口供即場破案' },
                  ].map((a) => (
                    <div key={a.n} className="bg-black/55 border border-white/10 p-2">
                      <div className="font-tech text-[9px] text-amber-300 font-bold">{a.n}</div>
                      <div className="text-[11px] font-black text-white mt-0.5">{a.t}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{a.d}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 5: 艦橋六大核心設施總覽
           * ============================================================ */}
          {step === 5 && (
            <motion.div
              key="s5"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              className="clip-chamfer brushed-steel border-t-4 border-cyan-400 p-4 space-y-3"
            >
              <div>
                <div className="font-tech text-[10px] tracking-[0.2em] text-cyan-300 font-bold">
                  ARK FACILITIES // 艦橋全功能一覽
                </div>
                <h2 className="text-sm font-black text-white">大廳同底部導覽列全部功能一次過睇明：</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    Icon: Gift,
                    title: '每日簽到 & 今日值班令',
                    desc: '每日開 App 自動簽到領 7 日禮；打 1 關（3 分鐘）即蓋今日紅印保連勝，配備斷簽保護罩。',
                    accent: 'border-emerald-400 text-emerald-300',
                  },
                  {
                    Icon: AlertTriangle,
                    title: '宿敵清算＆退件急件箱',
                    desc: '系統自動記低你答錯過嘅題目，點擊清算宿敵即享 2x 雙倍信用點！',
                    accent: 'border-rose-500 text-rose-300',
                  },
                  {
                    Icon: Users,
                    title: '幹員編成 & 招募終端',
                    desc: '用信用點抽四大勢力幹員（各有提示／狙擊／護盾技），帶出戰升信賴度免費解鎖 Skin 1–3！',
                    accent: 'border-cyan-400 text-cyan-300',
                  },
                  {
                    Icon: BookOpen,
                    title: '急救圖鑑（考前溫書艙）',
                    desc: '自動彙整全學期生字卡、文法筆記同怪物圖鑑，測驗考試前 3 分鐘極速重溫！',
                    accent: 'border-sky-400 text-sky-300',
                  },
                  {
                    Icon: Store,
                    title: '補給站 & 課堂空投密令',
                    desc: '儲信用點兌換中心真實獎品與課堂特權；落堂輸入老師白板密令即領全班空投！',
                    accent: 'border-amber-400 text-amber-300',
                  },
                  {
                    Icon: Award,
                    title: '勳章分享、排行榜與靜音模式',
                    desc: '解鎖稱號勳章同每週衝榜；搭車無耳機可按頂部耳機鍵開「靜音通勤模式」！',
                    accent: 'border-purple-400 text-purple-300',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className={`bg-black/50 border-l-2 p-2.5 flex items-start gap-2.5 ${item.accent}`}
                  >
                    <item.Icon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white">{item.title}</div>
                      <div className="text-[11px] text-slate-300 leading-snug mt-0.5">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-cyan-500/10 border border-cyan-400/30 px-3 py-2 flex items-center gap-2 text-[11px] text-cyan-100">
                <Headphones className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>小貼士：隨時想再睇呢套教學，可以去大廳右上角「設定（齒輪）」按「重溫 3.0 教學導覽」！</span>
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STEP 6: 選定駐艦看板幹員 & 領取 +150 CR
           * ============================================================ */}
          {step === 6 && (
            <motion.div
              key="s6"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="clip-chamfer brushed-steel border-t-4 border-amber-400 p-5 space-y-4"
            >
              <div>
                <div className="flex items-center gap-1.5 font-tech text-[10px] tracking-[0.22em] text-amber-300 font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> FINAL STEP // FEATURED OPERATOR
                </div>
                <h2 className="text-lg font-black text-white mt-0.5">
                  全套導覽完成！揀選駐守艦橋嘅看板幹員
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  你隨時可以喺「幹員編成」更換駐艦角色同解鎖 Skin 1–3；完成後系統會於資料庫記錄你的導覽完成狀態。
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
                    進入艦橋後可立即前往「招募終端」招募你的第一批 N.O.A.H. 幹員！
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
                  : '完成導覽・領取 +150 CR 並進駐艦橋'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 底部統一導覽控制列（上一步 / 下一步） */}
      <footer className="relative z-20 px-4 py-3 safe-bottom max-w-2xl w-full mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={goPrev}
            className="border border-white/15 bg-black/55 px-4 py-2.5 font-tech text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-25 hover:border-cyan-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 上一步
          </button>

          {step < TOTAL_STEPS - 1 && (
            <button
              type="button"
              onClick={goNext}
              className={`clip-chamfer-sm flex-1 py-2.5 px-5 font-display text-xs font-black tracking-[0.18em] inline-flex items-center justify-center gap-2 transition ${
                (step === 1 && !radioDone) || (step === 2 && !gateDone) || (step === 3 && !loungeDone)
                  ? 'bg-slate-800 border border-white/15 text-slate-300 hover:bg-slate-700'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              {(step === 1 && !radioDone) || (step === 2 && !gateDone) || (step === 3 && !loungeDone)
                ? '略過試玩・下一步'
                : '下一步'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
