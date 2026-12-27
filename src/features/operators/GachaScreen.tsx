import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Eye,
  FastForward,
  Radio,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { RollingNumber } from '../../components/RollingNumber';
import { FACTION_META, MEDIA_ASSETS, OP_PLACEHOLDER } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { Operator } from '../../types/game';
import { haptics } from '../../utils/haptics';

/**
 * 🎲 幹員招募終端 3.0（完整還原 R2 躍遷原片 ＋ 暗牌逐張 3D 翻開神秘感！）
 * - 來源永遠對接 Content_DB -> Operator_Pool（含訪客唯讀實裝卡池）
 * - 階段 1：招募主介面（顯示實裝幹員總數與 SSR 5% / SR 25% / R 70% 保底規則）
 * - 階段 2：全屏 R2 `gacha.mp4` 躍遷星門 ＋ 稀有度星環光色預告 ＋ 飛散光卡 ＋ SSR 警報音效
 * - 階段 3：全屏 R2 `gacha_card_reveal.mp4` 暗牌解密舞台——所有 10 張卡預設蓋牌加密，
 *          點擊逐張 3D 翻轉揭曉（配 R / SR / SSR 三階專屬翻牌音效），翻中 SSR 或新 SR 更觸發全屏特寫！
 *          另設「順序逐張翻開」與「一鍵全開」方便不同節奏嘅玩家。
 */
export const GachaScreen: React.FC = () => {
  const {
    user,
    allOperators,
    inventory,
    guidedTourPhase,
    setView,
    setGuidedTourPhase,
    setCoinsExact,
    updateCoinsAndExp,
    applyPulledOperators,
    refreshAllData,
    showToast,
  } = useGameStore();

  const isGuidedGacha = guidedTourPhase === 'gacha_pull';

  const [stage, setStage] = useState<'banner' | 'warp' | 'reveal'>('banner');
  const [pulling, setPulling] = useState(false);
  const [pulledCards, setPulledCards] = useState<Operator[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [spotlightCard, setSpotlightCard] = useState<Operator | null>(null);
  const [warpReady, setWarpReady] = useState(false);
  const [autoFlipping, setAutoFlipping] = useState(false);

  const warpTimerRef = useRef<number | null>(null);
  const ssrTimerRef = useRef<number | null>(null);
  const autoFlipRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (warpTimerRef.current) window.clearTimeout(warpTimerRef.current);
    if (ssrTimerRef.current) window.clearTimeout(ssrTimerRef.current);
    if (autoFlipRef.current) window.clearInterval(autoFlipRef.current);
    warpTimerRef.current = null;
    ssrTimerRef.current = null;
    autoFlipRef.current = null;
  };

  useEffect(() => {
    // 確保進入招募終端時已載入真實 Content_DB -> Operator_Pool
    if (allOperators.length === 0 || allOperators[0]?.cardId.startsWith('DEMO_')) {
      apiClient.fetchOperatorPool(false).then((pool) => {
        if (pool.length > 0 && !pool[0].cardId.startsWith('DEMO_')) {
          useGameStore.setState({ allOperators: pool });
        }
      });
    }
    return () => {
      clearTimers();
      audioEngine.unduckBgm();
    };
  }, []);

  const bestRarity: 'SSR' | 'SR' | 'R' = pulledCards.some((c) => c.rarity === 'SSR')
    ? 'SSR'
    : pulledCards.some((c) => c.rarity === 'SR')
    ? 'SR'
    : 'R';

  const allRevealed = pulledCards.length > 0 && flippedIndices.length >= pulledCards.length;

  const enterRevealStage = () => {
    clearTimers();
    audioEngine.unduckBgm();
    setStage('reveal');
  };

  const handleRecruit = async (count: 1 | 10) => {
    if (!user || pulling) return;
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

    // 確保使用最新真實卡池
    let activePool = allOperators;
    if (user.isGuest && (activePool.length === 0 || activePool[0]?.cardId.startsWith('DEMO_'))) {
      const livePool = await apiClient.fetchOperatorPool(false);
      if (livePool.length > 0) {
        activePool = livePool;
        useGameStore.setState({ allOperators: livePool });
      }
    }

    const res = await apiClient.recruitOperators(user.studentId, count, Boolean(user.isGuest), {
      pool: activePool,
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

    applyPulledOperators(cards);
    setPulledCards(cards);
    setFlippedIndices([]);
    setSpotlightCard(null);
    setAutoFlipping(false);
    setWarpReady(false);
    setStage('warp');
    audioEngine.duckBgm();

    const hasSSR = cards.some((c) => c.rarity === 'SSR');
    if (hasSSR) {
      ssrTimerRef.current = window.setTimeout(() => {
        haptics.critical();
        audioEngine.playSfx('gacha_ssr');
      }, 2200);
    }

    warpTimerRef.current = window.setTimeout(() => {
      setWarpReady(true);
    }, 2400);

    if (!user.isGuest) {
      refreshAllData().catch(() => {});
    }
  };

  const flipSingleCard = (idx: number, suppressSpotlight = false) => {
    const card = pulledCards[idx];
    if (!card) return;
    if (flippedIndices.includes(idx)) {
      // 已翻開的卡點擊可檢視大圖詳情！
      audioEngine.playSfx('click');
      setSpotlightCard(card);
      return;
    }

    setFlippedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    if (card.rarity === 'SSR') {
      haptics.critical();
      audioEngine.playSfx('gacha_flip_ssr');
      if (!suppressSpotlight) setSpotlightCard(card);
    } else if (card.rarity === 'SR') {
      haptics.stamp();
      audioEngine.playSfx('gacha_flip_sr');
      if (!suppressSpotlight && card.isNew) setSpotlightCard(card);
    } else {
      haptics.tap();
      audioEngine.playSfx('gacha_flip_r');
    }
  };

  const flipRemainingSequentially = () => {
    if (autoFlipping) return;
    const remaining = pulledCards
      .map((_, i) => i)
      .filter((i) => !flippedIndices.includes(i));
    if (remaining.length === 0) return;

    setAutoFlipping(true);
    let ptr = 0;
    autoFlipRef.current = window.setInterval(() => {
      if (ptr >= remaining.length) {
        if (autoFlipRef.current) window.clearInterval(autoFlipRef.current);
        autoFlipRef.current = null;
        setAutoFlipping(false);
        return;
      }
      const targetIdx = remaining[ptr];
      const card = pulledCards[targetIdx];
      setFlippedIndices((prev) => (prev.includes(targetIdx) ? prev : [...prev, targetIdx]));
      if (card?.rarity === 'SSR') {
        haptics.critical();
        audioEngine.playSfx('gacha_flip_ssr');
      } else if (card?.rarity === 'SR') {
        audioEngine.playSfx('gacha_flip_sr');
      } else {
        audioEngine.playSfx('gacha_flip_r');
      }
      ptr++;
    }, 210);
  };

  const flipAllInstant = () => {
    clearTimers();
    setAutoFlipping(false);
    setFlippedIndices(pulledCards.map((_, i) => i));
    audioEngine.playSfx(bestRarity === 'SSR' ? 'gacha_flip_ssr' : 'gacha_flip_sr');
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#040811] overflow-hidden">
      {/* 依階段切換 R2 專屬高畫質背景原片 */}
      {stage === 'banner' && (
        <video
          autoPlay
          loop
          muted
          playsInline
          className="fixed inset-0 h-full w-full object-cover opacity-35 pointer-events-none"
          src={MEDIA_ASSETS.videos.briefing}
        />
      )}
      {stage === 'warp' && (
        <video
          autoPlay
          playsInline
          muted
          className="fixed inset-0 h-full w-full object-cover opacity-85 pointer-events-none"
          src={MEDIA_ASSETS.videos.gachaWarp}
        />
      )}
      {stage === 'reveal' && (
        <video
          autoPlay
          loop
          muted
          playsInline
          className="fixed inset-0 h-full w-full object-cover opacity-55 pointer-events-none"
          src={MEDIA_ASSETS.videos.gachaReveal}
        />
      )}
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none opacity-45" />

      {/* 頂部導航列 */}
      <header className="relative z-30 shrink-0 px-4 py-3 safe-top border-b border-amber-400/25 bg-black/70 backdrop-blur-md flex items-center justify-between">
        <button
          onClick={() => {
            if (isGuidedGacha && !allRevealed) {
              haptics.warning();
              audioEngine.playSfx('wrong');
              showToast('✨ 新手任務：請先完成一次招募並翻開幹員卡，再返艦橋認識主介面！', true);
              return;
            }
            clearTimers();
            audioEngine.unduckBgm();
            if (isGuidedGacha) {
              setGuidedTourPhase('lobby_tour');
            }
            setView('lobby');
          }}
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            isGuidedGacha && !allRevealed
              ? 'text-slate-500 cursor-not-allowed'
              : 'text-slate-300 hover:text-cyan-300'
          }`}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" /> {isGuidedGacha && !allRevealed ? '首抽任務中' : '返回艦橋'}
        </button>
        <div className="font-display text-[11px] sm:text-xs font-black tracking-[0.14em] sm:tracking-[0.2em] text-amber-300 truncate">
          {isGuidedGacha ? 'FIRST RECRUIT' : 'RECRUITMENT TERMINAL'}
        </div>
        <div className="font-display text-xs font-black text-amber-300">
          CR <RollingNumber value={user?.coins || 0} />
        </div>
      </header>

      {/* 🎯 新手強制招募引導橫幅 */}
      {isGuidedGacha && (
        <div className="relative z-30 shrink-0 bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-cyan-500/20 border-b border-amber-400/60 px-4 py-2 text-center">
          <div className="font-tech text-[10px] font-black text-amber-200 tracking-wider">
            {stage === 'banner'
              ? '🎯 新手必修 (1/2)：點擊下方【單次加密招募 100 CR】或【十連招募】召喚你嘅新幹員！'
              : stage === 'warp'
              ? '✨ 躍遷中！點擊畫面或稍候進入 3D 神秘翻牌階段！'
              : !allRevealed
              ? '🃏 新手必修 (2/2)：點擊暗牌逐張翻開（或按「順序翻牌／全開」）揭曉所有幹員！'
              : '🎉 招募儀式大成功！按下方金色按鈕返回艦橋，即刻帶你認識主介面並出擊第一關！'}
          </div>
        </div>
      )}

      <main className="relative z-20 flex-1 min-h-0 overflow-y-auto px-4 py-4 max-w-xl w-full mx-auto pb-12 flex flex-col">
        <AnimatePresence mode="wait">
          {/* ==============================================================
           * STAGE 1: 招募主卡池介面
           * ============================================================ */}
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
                      OPERATOR_POOL LIVE // 共 {allOperators.length} 名幹員
                    </div>
                    <div className="font-display text-base font-black text-white mt-0.5">
                      四大勢力幹員常駐招募
                    </div>
                    <div className="font-tech text-[10px] text-cyan-300 mt-0.5">
                      SSR 5% • SR 25% • R 70%（十連必得 SR+・重覆自動升星）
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
                  {pulling ? 'CONNECTING OPERATOR_POOL...' : '單次加密招募 // 100 CR'}
                </button>
                <button
                  disabled={pulling}
                  onClick={() => handleRecruit(10)}
                  className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 py-4 font-display text-sm font-black tracking-wider text-slate-950 shadow-lg active:scale-[0.98] transition disabled:opacity-50"
                >
                  {pulling ? 'CONNECTING OPERATOR_POOL...' : '十連加密招募 // 900 CR（9 折保底 SR+）'}
                </button>
              </div>
              <p className="font-tech text-[10px] text-center text-slate-400">
                ZERO IN-APP PURCHASES • 所有信用點皆透過英語學習實戰免費獲得
              </p>
            </motion.div>
          )}

          {/* ==============================================================
           * STAGE 2: 躍遷星門動畫 ＋ 光束色澤預告（R2 gacha.mp4）
           * ============================================================ */}
          {stage === 'warp' && (
            <motion.div
              key="warp"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={enterRevealStage}
              className="my-auto cursor-pointer flex flex-col items-center justify-center py-6 space-y-6 text-center"
            >
              <div className="flex items-center justify-end w-full">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    enterRevealStage();
                  }}
                  className="inline-flex items-center gap-1 border border-white/25 bg-black/70 px-3 py-1 font-tech text-[11px] font-bold text-slate-200 hover:border-amber-400"
                >
                  <FastForward className="w-3.5 h-3.5" /> SKIP
                </button>
              </div>

              {/* 旋轉躍遷星環（依最高稀有度呈現青／紫／耀金光暈） */}
              <div className="relative w-64 h-64 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                  className={`absolute inset-0 rounded-full border-2 border-dashed ${
                    bestRarity === 'SSR'
                      ? 'border-amber-400 shadow-[0_0_90px_rgba(241,196,15,0.85)]'
                      : bestRarity === 'SR'
                      ? 'border-purple-400 shadow-[0_0_70px_rgba(168,85,247,0.75)]'
                      : 'border-cyan-400 shadow-[0_0_60px_rgba(0,229,255,0.65)]'
                  }`}
                />
                <motion.div
                  initial={{ scale: 0.6, opacity: 0.4 }}
                  animate={{ scale: [0.92, 1.06, 0.96], opacity: 1 }}
                  transition={{ repeat: Infinity, duration: 2.2 }}
                  className={`w-48 h-48 rounded-full border-2 flex flex-col items-center justify-center backdrop-blur-md ${
                    bestRarity === 'SSR'
                      ? 'border-amber-300 bg-amber-950/70'
                      : bestRarity === 'SR'
                      ? 'border-purple-300 bg-purple-950/70'
                      : 'border-cyan-300 bg-[#05182b]/75'
                  }`}
                >
                  <Radio
                    className={`w-12 h-12 mb-2 animate-pulse ${
                      bestRarity === 'SSR'
                        ? 'text-amber-300'
                        : bestRarity === 'SR'
                        ? 'text-purple-300'
                        : 'text-cyan-300'
                    }`}
                  />
                  <div className="font-display text-sm font-black tracking-[0.2em] text-white">
                    SIGNAL LOCKED
                  </div>
                  <div className="font-tech text-[10px] text-amber-200 mt-1">
                    {pulledCards.length} 份加密檔案已捕獲
                  </div>
                </motion.div>
              </div>

              <div className="space-y-2">
                <div
                  className={`font-display text-sm font-black tracking-[0.22em] ${
                    bestRarity === 'SSR'
                      ? 'text-amber-300'
                      : bestRarity === 'SR'
                      ? 'text-purple-300'
                      : 'text-cyan-300'
                  }`}
                >
                  {bestRarity === 'SSR'
                    ? '警告：偵測到超規格金色 SSR 訊號！！'
                    : bestRarity === 'SR'
                    ? '高頻紫色 SR 共振訊號抵達！'
                    : '標準青色幹員訊號抵達'}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    enterRevealStage();
                  }}
                  className={`clip-chamfer-sm px-8 py-3 font-display text-xs font-black tracking-[0.2em] transition ${
                    warpReady
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.65)] animate-pulse'
                      : 'border border-cyan-400/60 bg-black/70 text-cyan-200'
                  }`}
                >
                  進入暗牌解密室・逐張親手翻開 ➔
                </button>
              </div>
            </motion.div>
          )}

          {/* ==============================================================
           * STAGE 3: 暗牌陣列逐張 3D 翻轉揭曉（保留神秘感！）
           * ============================================================ */}
          {stage === 'reveal' && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-3"
            >
              {/* 頂部解密控制條 */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/70 border border-white/15 px-3 py-2 backdrop-blur-md">
                <div>
                  <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                    DECRYPTION STAGE // 已揭曉 {flippedIndices.length} / {pulledCards.length}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {allRevealed
                      ? '點擊任意幹員卡可檢視詳細檔案與技能'
                      : '逐張點擊下方加密暗牌揭開神秘幹員！'}
                  </div>
                </div>

                {!allRevealed && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={autoFlipping}
                      onClick={flipRemainingSequentially}
                      className="border border-amber-400 bg-amber-400/15 hover:bg-amber-400 hover:text-slate-950 px-2.5 py-1.5 font-tech text-[10px] font-black text-amber-200 transition disabled:opacity-40"
                    >
                      順序逐張翻開
                    </button>
                    <button
                      type="button"
                      onClick={flipAllInstant}
                      className="border border-white/20 bg-black/60 px-2.5 py-1.5 font-tech text-[10px] font-bold text-slate-300 hover:text-white"
                    >
                      全開
                    </button>
                  </div>
                )}
              </div>

              {/* 10 張卡或單抽大卡 3D 翻牌陣列 */}
              <div
                className={`grid gap-2.5 ${
                  pulledCards.length === 1
                    ? 'grid-cols-1 max-w-[240px] mx-auto py-4'
                    : 'grid-cols-2 sm:grid-cols-5'
                }`}
              >
                {pulledCards.map((card, i) => {
                  const flipped = flippedIndices.includes(i);
                  const isSSR = card.rarity === 'SSR';
                  const isSR = card.rarity === 'SR';

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => flipSingleCard(i)}
                      style={{ perspective: '900px' }}
                      className="relative w-full aspect-[2/3] text-left focus:outline-none group"
                    >
                      <motion.div
                        initial={false}
                        animate={{ rotateY: flipped ? 180 : 0 }}
                        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformStyle: 'preserve-3d' }}
                        className="relative w-full h-full"
                      >
                        {/* === 暗牌背面（未翻開前保持神秘，只透過隱約能量縫暗示高稀有！） === */}
                        <div
                          style={{ backfaceVisibility: 'hidden' }}
                          className={`absolute inset-0 clip-chamfer-sm border-2 flex flex-col items-center justify-center p-2 overflow-hidden transition ${
                            isSSR
                              ? 'border-amber-400/85 bg-gradient-to-b from-[#1e1505] via-[#090d16] to-[#1a1104] shadow-[0_0_24px_rgba(241,196,15,0.45)]'
                              : isSR
                              ? 'border-purple-400/75 bg-gradient-to-b from-[#170b24] via-[#090d16] to-[#13081f] shadow-[0_0_18px_rgba(168,85,247,0.35)]'
                              : 'border-cyan-500/45 bg-gradient-to-b from-[#081a2b] via-[#050b14] to-[#071422]'
                          } group-hover:scale-[1.03]`}
                        >
                          <div className="absolute inset-0 hud-grid-overlay opacity-40" />
                          <span className="absolute top-1.5 left-2 font-tech text-[9px] text-slate-400">
                            #{String(i + 1).padStart(2, '0')}
                          </span>
                          <Zap
                            className={`w-8 h-8 mb-2 ${
                              isSSR
                                ? 'text-amber-300 animate-pulse'
                                : isSR
                                ? 'text-purple-300'
                                : 'text-cyan-400/80'
                            }`}
                          />
                          <div className="font-display text-[11px] font-black tracking-[0.2em] text-white">
                            N.O.A.H.
                          </div>
                          <div className="font-tech text-[9px] text-cyan-300/80 mt-1">
                            TAP TO DECRYPT
                          </div>
                        </div>

                        {/* === 卡牌正面（3D 翻開後揭曉立繪與星數） === */}
                        <div
                          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                          className={`absolute inset-0 clip-chamfer-sm border-2 bg-slate-950 overflow-hidden flex flex-col ${
                            isSSR
                              ? 'border-amber-400 shadow-[0_0_28px_rgba(241,196,15,0.6)]'
                              : isSR
                              ? 'border-purple-400 shadow-[0_0_18px_rgba(168,85,247,0.4)]'
                              : 'border-cyan-500/50'
                          }`}
                        >
                          <span className="absolute top-1.5 left-1.5 z-10 bg-black/85 px-1.5 py-0.5 font-tech text-[9px] font-black text-amber-300">
                            {card.rarity}
                          </span>
                          <span
                            className={`absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 font-tech text-[9px] font-black ${
                              card.isNew
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-cyan-950/90 border border-cyan-400/60 text-cyan-200'
                            }`}
                          >
                            {card.isNew ? 'NEW!' : `★${card.currentStars || 1} (+1)`}
                          </span>
                          <img
                            src={card.imageUrl || OP_PLACEHOLDER}
                            alt={card.nameZh}
                            onError={(e) => {
                              e.currentTarget.src = OP_PLACEHOLDER;
                            }}
                            className="w-full flex-1 min-h-0 object-cover object-top bg-slate-900"
                          />
                          <div className="shrink-0 bg-black/90 border-t border-white/10 px-1.5 py-1.5 text-center">
                            <div className="text-[11px] font-black text-white truncate">{card.nameZh}</div>
                            <div className="font-tech text-[8px] text-slate-400 truncate">
                              #{String(i + 1).padStart(2, '0')} · {FACTION_META[card.factionKey]?.nameZh || card.faction}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </button>
                  );
                })}
              </div>

              {/* 全數揭曉後的結算與下一步按鈕 */}
              {allRevealed && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2.5 pt-1"
                >
                  <div className="bg-black/65 border-l-2 border-amber-400 px-3 py-2 flex items-center justify-between font-tech text-[11px]">
                    <span className="text-slate-200">
                      本次共招募 <strong className="text-white">{pulledCards.length}</strong> 名幹員
                    </span>
                    <span className="text-cyan-300 font-bold">
                      新加入 {pulledCards.filter((c) => c.isNew).length} · 重覆升星{' '}
                      {pulledCards.filter((c) => !c.isNew).length}
                    </span>
                  </div>

                  {isGuidedGacha ? (
                    <button
                      type="button"
                      onClick={() => {
                        haptics.critical();
                        audioEngine.playSfx('clear');
                        setGuidedTourPhase('lobby_tour');
                        setView('lobby');
                      }}
                      className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 py-3.5 font-display text-xs font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.5)] animate-pulse"
                    >
                      ✨ 招募完成！返回艦橋認識主介面 ➔
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() => {
                          setPulledCards([]);
                          setFlippedIndices([]);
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
                  )}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* === 🌟 SSR / 幹員大圖解密特寫彈窗 === */}
      <AnimatePresence>
        {spotlightCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSpotlightCard(null)}
            className="fixed inset-0 z-50 bg-black/88 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.88, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`clip-chamfer relative w-full max-w-sm border-2 bg-[#071120] overflow-hidden shadow-2xl ${
                spotlightCard.rarity === 'SSR'
                  ? 'border-amber-400 shadow-[0_0_70px_rgba(241,196,15,0.65)]'
                  : spotlightCard.rarity === 'SR'
                  ? 'border-purple-400 shadow-[0_0_50px_rgba(168,85,247,0.5)]'
                  : 'border-cyan-400'
              }`}
            >
              <button
                type="button"
                onClick={() => setSpotlightCard(null)}
                className="absolute top-3 right-3 z-20 bg-black/70 border border-white/20 p-1.5 text-slate-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative h-72 bg-slate-950 flex items-end justify-center overflow-hidden">
                <div
                  className={`pointer-events-none absolute inset-0 ${
                    spotlightCard.rarity === 'SSR'
                      ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(241,196,15,0.35),transparent_70%)]'
                      : 'bg-[radial-gradient(circle_at_50%_30%,rgba(168,85,247,0.3),transparent_70%)]'
                  }`}
                />
                <img
                  src={spotlightCard.imageUrl || OP_PLACEHOLDER}
                  alt={spotlightCard.nameZh}
                  onError={(e) => {
                    e.currentTarget.src = OP_PLACEHOLDER;
                  }}
                  className="relative z-10 h-full w-full object-contain object-bottom"
                />
                <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 font-display text-xs font-black ${
                      spotlightCard.rarity === 'SSR'
                        ? 'bg-amber-400 text-slate-950'
                        : spotlightCard.rarity === 'SR'
                        ? 'bg-purple-500 text-white'
                        : 'bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {spotlightCard.rarity}
                  </span>
                  <span className="bg-black/80 border border-white/20 px-2 py-0.5 font-tech text-[10px] font-bold text-emerald-300">
                    {spotlightCard.isNew ? '✨ NEW OPERATIVE' : `★${spotlightCard.currentStars || 1} 潛能 +1`}
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-2.5 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-black text-white">{spotlightCard.nameZh}</h3>
                    <div className="font-tech text-[10px] text-cyan-300">
                      {spotlightCard.nameEn} · {FACTION_META[spotlightCard.factionKey]?.nameZh || spotlightCard.faction}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 font-tech text-xs text-amber-300 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {spotlightCard.currentStars || 0}
                  </div>
                </div>

                <div className="bg-black/50 border-l-2 border-cyan-400 px-3 py-2 text-xs text-slate-200 space-y-0.5">
                  <div>
                    主動技：<strong className="text-cyan-300">{spotlightCard.activeSkill}</strong>（{spotlightCard.chargeCost} SP）
                  </div>
                  {spotlightCard.profile && <div className="text-[11px] text-slate-400">{spotlightCard.profile}</div>}
                </div>

                <button
                  type="button"
                  onClick={() => setSpotlightCard(null)}
                  className="clip-chamfer-sm w-full bg-amber-400 py-2.5 font-display text-xs font-black tracking-[0.2em] text-slate-950 flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-4 h-4" /> 繼續揭曉其他檔案
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
