import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Zap, CheckCircle2, ArrowRight } from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { ENEMY_COMPENDIUM, NAVIGATORS } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';

/**
 * 🚀 黃金前 3 分鐘互動首戰（新手與訪客試玩合一）
 * 60 秒內親身體驗：萊拉通訊 ➔ 批核生字作戰計劃書撃破小怪 ➔ 紅筆劃除贅字 ➔ 選定看板幹員直入大廳
 */
export const GoldenOnboarding: React.FC = () => {
  const { user, inventory, setFeaturedOperator, setView, recordEnemyKill, showToast } = useGameStore();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [stamped, setStamped] = useState(false);
  const [struckWord, setStruckWord] = useState<string | null>(null);
  const [pickedCardId, setPickedCardId] = useState(inventory[0]?.cardId || '');

  const drone = ENEMY_COMPENDIUM[0]; // 巡邏機械蜂

  const finishOnboarding = () => {
    if (pickedCardId) setFeaturedOperator(pickedCardId, 'DEFAULT');
    if (user) {
      try {
        localStorage.setItem(`noah2_onboarded_${user.studentId}`, 'true');
      } catch {}
    }
    audioEngine.playSfx('clear');
    showToast('⚓ 歡迎正式進駐 N.O.A.H. 艦橋！今日 3 分鐘值班令已開啟！');
    setView('lobby');
  };

  const handleVocabOrder = (word: string) => {
    if (word === 'resilient') {
      audioEngine.playSfx('stamp');
      audioEngine.playSfx('hit_critical');
      setStamped(true);
      recordEnemyKill(drone.id);
      setTimeout(() => {
        setStamped(false);
        setStep(2);
      }, 950);
    } else {
      audioEngine.playSfx('wrong');
      showToast('💡 萊拉提示：堅韌、能迅速恢復的英文係 resilient 呀！', true);
    }
  };

  const handleStrikeWord = (word: string) => {
    if (word.toLowerCase() === 'been') {
      audioEngine.playSfx('counter_slash');
      setStruckWord(word);
      setTimeout(() => setStep(3), 900);
    } else {
      audioEngine.playSfx('wrong');
      showToast('💡 凱爾提示：was restored 已經係過去被動式，中間邊個字係多餘嘅？', true);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#050b14] px-4 py-6 safe-top safe-bottom flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        {/* Progress Pills */}
        <div className="flex gap-2 mb-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                i <= step ? 'bg-cyan-400 shadow-[0_0_8px_#00e5ff]' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="rounded-3xl border border-cyan-400/40 bg-[#081526]/95 p-5 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <img
                  src={NAVIGATORS.lyra.img}
                  alt="Lyra"
                  className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-amber-400"
                />
                <div>
                  <div className="text-[10px] font-mono text-amber-400 font-bold">INCOMING TRANSMISSION</div>
                  <div className="text-base font-black text-white">♀ 首席領航員・萊拉</div>
                </div>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed mb-4">
                「艦長，緊急狀況！巴別塔病毒剛鎖死咗星港外圍數據，前方偵測到 <span className="text-rose-400 font-bold">巡邏機械蜂</span>！
                喺 N.O.A.H.，你唔係做練習紙——你係坐鎮艦橋批簽 <span className="text-cyan-300 font-bold">作戰計劃書</span> 嘅指揮官！」
              </p>
              <button
                onClick={() => {
                  audioEngine.playSfx('click');
                  setStep(1);
                }}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 py-3.5 text-sm font-black text-slate-950 flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" /> 立即體驗首戰（60 秒）
              </button>
              <button
                onClick={finishOnboarding}
                className="w-full mt-2 py-2 text-xs text-slate-500 hover:text-slate-300"
              >
                略過教學直接進入艦橋
              </button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="clip-chamfer desk-vocab-surface p-4 relative overflow-hidden"
            >
              <div className="text-[10px] font-mono text-cyan-300 font-bold mb-2">
                📡 教學 1/2 // 偵察作戰計劃書（生字密鑰突擊）
              </div>
              <div className="relative h-40 rounded-2xl bg-slate-950/80 border border-cyan-500/30 flex items-center justify-center mb-3 overflow-hidden">
                <img
                  src={drone.imageUrl}
                  alt={drone.name}
                  className={`h-32 object-contain animate-enemy-hover transition ${stamped ? 'opacity-20 scale-125' : ''}`}
                />
                <div className="absolute top-2 left-2 rounded-md bg-rose-500/20 border border-rose-500/50 px-2 py-0.5 text-[10px] font-mono text-rose-300">
                  TARGET: {drone.name}
                </div>
                {stamped && (
                  <div className="animate-stamp-slam absolute rounded-xl border-4 border-cyan-300 bg-cyan-500/20 px-4 py-1 text-lg font-black tracking-widest text-cyan-200">
                    ⚡ 突擊授權 PASSED!
                  </div>
                )}
              </div>
              <div className="text-xs text-amber-300 font-bold mb-1">
                敵方弱點詞義：「具適應力的；堅韌能迅速恢復的」
              </div>
              <div className="text-sm text-white mb-3 leading-relaxed">
                Astronauts must be <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">____</span> during space missions.
              </div>
              <div className="grid grid-cols-2 gap-2">
                {['resilient', 'fragile', 'sleepy', 'careless'].map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleVocabOrder(opt)}
                    className="rounded-xl border border-cyan-400/40 bg-slate-900/80 py-3 text-sm font-bold text-white hover:bg-cyan-400/20 active:scale-95 transition"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="desk-grammar-blueprint p-4"
            >
              <div className="font-tech text-[10px] text-[#0369a1] font-black tracking-widest mb-2 border-b-2 border-[#0284c7] pb-1.5">
                🏛️ 教學 2/2 // ARCHITECTURAL BLUEPRINT（紅筆劃除多餘贅字）
              </div>
              <p className="text-xs text-[#0c2340] font-semibold mb-3">
                巴別塔病毒在下方工程協議植入了 <strong className="text-rose-600">1 個多餘贅字</strong>，請直接點擊該字用朱紅批註筆切除！
              </p>
              <div className="border-2 border-[#0284c7]/40 bg-white/85 p-4 flex flex-wrap gap-2 mb-4">
                {['The', 'oxygen', 'log', 'was', 'been', 'restored', 'safely.'].map((w, idx) => {
                  const isStruck = struckWord === w;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleStrikeWord(w)}
                      className={`px-3 py-1.5 text-sm font-black border-2 transition ${
                        isStruck
                          ? 'border-emerald-600 bg-emerald-100 text-emerald-800 line-through scale-95'
                          : 'border-[#0284c7]/45 bg-white text-[#0c2340] hover:border-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:line-through'
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
              {struckWord && (
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-black">
                  <CheckCircle2 className="w-4 h-4" /> 完美切除多餘贅字 &ldquo;been&rdquo;！護盾瓦解！
                </div>
              )}
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl border border-amber-400/45 bg-[#091525]/95 p-5"
            >
              <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold mb-1">
                <Sparkles className="w-4 h-4" /> COMMANDER READY // 選定你的大廳看板幹員
              </div>
              <h2 className="text-xl font-black text-white mb-2">首戰告捷！誰來駐守艦橋主畫面？</h2>
              <p className="text-xs text-slate-400 mb-3">
                帶著心儀幹員出戰可累積信賴度並解鎖特典造型（Skin 1–3），隨時可於幹員宿舍更換！
              </p>
              <div className="grid grid-cols-2 gap-2.5 mb-4 max-h-60 overflow-y-auto pr-1">
                {inventory.slice(0, 4).map((op) => {
                  const active = pickedCardId === op.cardId;
                  return (
                    <button
                      key={op.cardId}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setPickedCardId(op.cardId);
                      }}
                      className={`rounded-2xl border p-2 text-left transition ${
                        active
                          ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_16px_rgba(241,196,15,0.28)]'
                          : 'border-slate-700 bg-slate-900/70'
                      }`}
                    >
                      <img
                        src={op.imageUrl}
                        alt={op.nameZh}
                        className="w-full h-28 object-cover object-top rounded-xl mb-1.5 bg-slate-950"
                      />
                      <div className="text-xs font-bold text-white truncate">{op.nameZh}</div>
                      <div className="text-[10px] text-cyan-300 font-mono">{op.faction}</div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={finishOnboarding}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3.5 text-sm font-black text-slate-950 flex items-center justify-center gap-2"
              >
                進駐 N.O.A.H. 方舟艦橋 <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
