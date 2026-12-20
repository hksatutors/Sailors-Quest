import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Sparkles, Zap } from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { RollingNumber } from '../../components/RollingNumber';
import { MEDIA_ASSETS } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { Operator } from '../../types/game';
import { haptics } from '../../utils/haptics';

/**
 * 🎲 幹員招募終端（2.0 開盒儀式版：對齊 SSR 5% / SR 25% / R 70% + 光束色澤預告＋撕開信封動畫）
 */
export const GachaScreen: React.FC = () => {
  const {
    user,
    allOperators,
    inventory,
    setView,
    setCoinsExact,
    updateCoinsAndExp,
    applyPulledOperators,
    refreshAllData,
    showToast,
  } = useGameStore();
  const [stage, setStage] = useState<'banner' | 'envelope' | 'reveal'>('banner');
  const [pulling, setPulling] = useState(false);
  const [pulledCards, setPulledCards] = useState<Operator[]>([]);

  const bestRarity: 'SSR' | 'SR' | 'R' = pulledCards.some((c) => c.rarity === 'SSR')
    ? 'SSR'
    : pulledCards.some((c) => c.rarity === 'SR')
    ? 'SR'
    : 'R';

  const handleRecruit = async (count: 1 | 10) => {
    if (!user) return;
    const cost = count === 10 ? 900 : 100;
    if (user.coins < cost) {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(`⚠️ 信用點不足！需要 ${cost} 點，目前持有 ${user.coins} 點。`, true);
      return;
    }

    setPulling(true);
    haptics.tap();
    audioEngine.playSfx('dossier_open');
    const res = await apiClient.recruitOperators(user.studentId, count, Boolean(user.isGuest), {
      pool: allOperators,
      inventory,
    });
    setPulling(false);

    if (!res.success) {
      showToast(res.message || '招募失敗', true);
      return;
    }

    const cards = res.pulledCards || [];
    if (res.remainingCoins !== undefined) setCoinsExact(res.remainingCoins);
    else updateCoinsAndExp(-cost, 0);

    // 即時疊加新幹員與重覆星數到本地 inventory，並背景同步伺服器最新資料！
    applyPulledOperators(cards);
    setPulledCards(cards);
    setStage('envelope');
    if (!user.isGuest) {
      refreshAllData().catch(() => {});
    }
  };

  const openEnvelope = () => {
    if (bestRarity === 'SSR') {
      haptics.critical();
      audioEngine.playSfx('gacha_ssr');
    } else {
      haptics.stamp();
      audioEngine.playSfx('gacha_flip');
    }
    setStage('reveal');
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#040811] overflow-hidden">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 h-full w-full object-cover opacity-35 pointer-events-none"
        src={MEDIA_ASSETS.videos.briefing}
      />
      {/* 預留 SSR 金光開箱過場片自動掛載位（上傳 R2 /Background/SSR_Reveal.mp4 後自動觸發） */}
      {stage === 'envelope' && bestRarity === 'SSR' && (
        <video
          autoPlay
          muted
          playsInline
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="fixed inset-0 h-full w-full object-cover opacity-65 pointer-events-none z-10"
          src={MEDIA_ASSETS.videos.ssrReveal}
        />
      )}
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />

      <header className="relative z-20 px-4 py-3 safe-top border-b border-amber-400/25 bg-black/65 backdrop-blur-md flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="font-display text-xs font-black tracking-[0.2em] text-amber-300">RECRUITMENT TERMINAL</div>
        <div className="font-display text-xs font-black text-amber-300">
          CR <RollingNumber value={user?.coins || 0} />
        </div>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-4 max-w-xl w-full mx-auto pb-12 flex flex-col">
        <AnimatePresence mode="wait">
          {stage === 'banner' && (
            <motion.div
              key="banner"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="my-auto space-y-4"
            >
              <div className="clip-chamfer border border-cyan-400/50 overflow-hidden bg-slate-950 shadow-[0_0_40px_rgba(0,229,255,0.2)]">
                <img src={MEDIA_ASSETS.gachaBanner} alt="Recruit Banner" className="w-full aspect-[3/2] object-cover" />
                <div className="p-4 flex items-center justify-between bg-[#071324] border-t border-cyan-400/30">
                  <div>
                    <div className="font-tech text-[10px] text-amber-300 tracking-[0.2em] font-bold">
                      FOUR FACTIONS // STANDARD HEADHUNTING
                    </div>
                    <div className="font-display text-base font-black text-white mt-0.5">四大勢力幹員常駐招募</div>
                    <div className="font-tech text-[10px] text-cyan-300 mt-0.5">
                      SSR 5% • SR 25% • R 70%（十連必得 SR+）
                    </div>
                  </div>
                  <Sparkles className="w-6 h-6 text-amber-400 shrink-0" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  disabled={pulling}
                  onClick={() => handleRecruit(1)}
                  className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 py-4 font-display text-sm font-black tracking-wider text-slate-950 shadow-lg active:scale-[0.98] transition disabled:opacity-50"
                >
                  {pulling ? 'DECRYPTING SIGNAL...' : '🧭 單次招募 // 100 CR'}
                </button>
                <button
                  disabled={pulling}
                  onClick={() => handleRecruit(10)}
                  className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 py-4 font-display text-sm font-black tracking-wider text-slate-950 shadow-lg active:scale-[0.98] transition disabled:opacity-50"
                >
                  {pulling ? 'DECRYPTING SIGNAL...' : '⚡ 十連招募 // 900 CR（9 折保底 SR+）'}
                </button>
              </div>
              <p className="font-tech text-[10px] text-center text-slate-400">
                ZERO IN-APP PURCHASES • 所有信用點皆透過英語學習實戰免費獲得
              </p>
            </motion.div>
          )}

          {/* ✉️ 光束預告＋撕開機密檔案袋儀式 */}
          {stage === 'envelope' && (
            <motion.div
              key="envelope"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              onClick={openEnvelope}
              className="my-auto cursor-pointer flex flex-col items-center justify-center py-8 space-y-5 text-center"
            >
              <div className="font-tech text-xs tracking-[0.28em] text-cyan-300 animate-pulse">
                INCOMING OPERATOR DOSSIER // 點擊撕開封條
              </div>
              <div
                className={`clip-chamfer relative w-64 h-80 border-2 flex flex-col items-center justify-center p-6 transition ${
                  bestRarity === 'SSR'
                    ? 'border-amber-400 bg-gradient-to-b from-amber-500/35 via-[#1c1305] to-slate-950 shadow-[0_0_80px_rgba(241,196,15,0.75)]'
                    : bestRarity === 'SR'
                    ? 'border-purple-400 bg-gradient-to-b from-purple-500/30 via-[#150a24] to-slate-950 shadow-[0_0_65px_rgba(168,85,247,0.65)]'
                    : 'border-cyan-400 bg-gradient-to-b from-cyan-500/25 via-[#07182b] to-slate-950 shadow-[0_0_50px_rgba(0,229,255,0.5)]'
                }`}
              >
                <div className="w-full h-3 hazard-stripe mb-6" />
                <Zap
                  className={`w-16 h-16 mb-3 animate-bounce ${
                    bestRarity === 'SSR' ? 'text-amber-300' : bestRarity === 'SR' ? 'text-purple-300' : 'text-cyan-300'
                  }`}
                />
                <div className="font-display text-lg font-black tracking-widest text-white">N.O.A.H. SEALED</div>
                <div className="font-tech text-[11px] text-amber-300 mt-1">
                  {bestRarity === 'SSR' ? '🌟 偵測到超規格金色訊號！' : bestRarity === 'SR' ? '💜 偵測到高頻紫色訊號！' : '💠 標準幹員訊號抵達'}
                </div>
                <div className="w-full h-3 hazard-stripe mt-6" />
              </div>
              <div className="font-display text-sm font-black text-amber-300 tracking-widest">
                TAP TO UNSEAL // 點擊立即開盒！
              </div>
            </motion.div>
          )}

          {stage === 'reveal' && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <div className="text-center">
                <div className="font-tech text-[10px] tracking-[0.25em] text-amber-300 font-bold">
                  HEADHUNTING RESULT // 共 {pulledCards.length} 張幹員檔案
                </div>
                <h2 className="font-display text-xl font-black text-white">新進幹員報到</h2>
                <div className="font-tech text-[10px] text-cyan-300 mt-0.5">
                  新幹員 {pulledCards.filter((c) => c.isNew).length} 名 · 重覆潛能升星{' '}
                  {pulledCards.filter((c) => !c.isNew).length} 名
                </div>
              </div>
              <div
                className={`grid gap-2 ${
                  pulledCards.length === 1 ? 'grid-cols-1 max-w-xs mx-auto' : 'grid-cols-2 sm:grid-cols-5'
                }`}
              >
                {pulledCards.map((card, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, rotateY: 90, scale: 0.85 }}
                    animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                    transition={{ delay: i * 0.05, duration: 0.3 }}
                    className={`relative clip-chamfer-sm border-2 p-2 bg-slate-950 text-center ${
                      card.rarity === 'SSR'
                        ? 'border-amber-400 shadow-[0_0_26px_rgba(241,196,15,0.55)]'
                        : card.rarity === 'SR'
                        ? 'border-purple-400 shadow-[0_0_16px_rgba(168,85,247,0.35)]'
                        : 'border-cyan-500/45'
                    }`}
                  >
                    <span className="absolute top-1.5 left-1.5 z-10 bg-black/80 px-1.5 py-0.5 font-tech text-[9px] text-slate-300">
                      #{String(i + 1).padStart(2, '0')}
                    </span>
                    <img
                      src={card.imageUrl}
                      alt={card.nameZh}
                      className="w-full h-28 sm:h-32 object-cover object-top mb-1.5 bg-slate-900"
                    />
                    <div className="font-tech text-[10px] font-black text-amber-300">
                      {card.rarity}{' '}
                      {card.isNew ? (
                        <span className="text-emerald-300">✨NEW</span>
                      ) : (
                        <span className="text-cyan-300">★{card.currentStars || 1} (+1)</span>
                      )}
                    </div>
                    <div className="text-xs font-black text-white truncate">{card.nameZh}</div>
                  </motion.div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    setPulledCards([]);
                    setStage('banner');
                  }}
                  className="clip-chamfer-sm bg-cyan-400 py-3 font-display text-xs font-black text-slate-950"
                >
                  繼續招募
                </button>
                <button
                  onClick={() => setView('operators')}
                  className="border border-amber-400 bg-amber-400/15 py-3 text-xs font-black text-amber-200"
                >
                  前往小隊＆看板設定 ➔
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
