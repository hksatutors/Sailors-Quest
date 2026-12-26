import React, { useEffect, useLayoutEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, Sparkles, X, Zap } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { NAVIGATORS } from '../config/assets';
import { useGameStore } from '../stores/useGameStore';
import { haptics } from '../utils/haptics';

interface TourStepConfig {
  id: string;
  selector: string;
  badge: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function markLobbyTourDone(studentId: string) {
  try {
    localStorage.setItem(`noah3_lobby_tour_${studentId}`, '1');
  } catch {}
}

export function hasDoneLobbyTour(studentId: string): boolean {
  try {
    return localStorage.getItem(`noah3_lobby_tour_${studentId}`) === '1';
  } catch {
    return false;
  }
}

/**
 * 🔦 真實艦橋互動聚光燈導覽 (Interactive Real-UI Spotlight Coach-Marks)
 * - 不再用抽象 PPT 簡報介紹艦橋，直接喺真實大廳挖空聚光燈指向關鍵按鈕！
 * - Step 1：引導去「招募終端」用剛領嘅 +150 CR 進行人生第一次 3D 翻牌抽卡
 * - Step 2：指向「今日 3 分鐘值班令」建立每日開 App 習慣
 * - Step 3：指向「死海探索星圖」並提示「每晚雙副官提醒」防斷簽
 */
export const LobbySpotlightTour: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { user, navigatorId, setView } = useGameStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const navObj = NAVIGATORS[navigatorId];
  const canAffordPull = (user?.coins || 0) >= 100;

  const finishTour = () => {
    haptics.tap();
    audioEngine.playSfx('click');
    if (user) markLobbyTourDone(user.studentId);
    setStepIdx(0);
    onClose();
  };

  const steps: TourStepConfig[] = [
    {
      id: 'gacha',
      selector: '[data-tour="nav-gacha"]',
      badge: 'SPOTLIGHT 01 / 03 // 第一抽儀式',
      title: canAffordPull ? '免費體驗你嘅第一張 3D 翻牌招募！' : '幹員招募終端（零課金抽 SSR）',
      body: canAffordPull
        ? '啱啱導覽送咗 +150 CR（單抽只需 100 CR）！即刻去「招募終端」體驗神秘密盒 3D 翻牌抽你第一位幹員，或者按「下一步」繼續睇艦橋！'
        : '平時打關儲到 100 CR 就可以嚟「招募終端」免費抽四大勢力幹員，解鎖戰鬥支援技能同特典 Skin！',
      actionLabel: canAffordPull ? '✨ 即刻去抽第一張卡！' : undefined,
      onAction: canAffordPull
        ? () => {
            finishTour();
            setView('gacha');
          }
        : undefined,
    },
    {
      id: 'daily',
      selector: '[data-tour="daily-shift"]',
      badge: 'SPOTLIGHT 02 / 03 // 每日 3 分鐘習慣',
      title: '每日一關：今日值班令',
      body: '每日打開 App 只需要 3 分鐘，打通 1 關就會自動蓋上今日紅印、儲 7 日簽到禮同維持連勝紀錄（每週仲免費送 1 個斷簽保護罩）！',
    },
    {
      id: 'starmap',
      selector: '[data-tour="starmap-cta"]',
      badge: 'SPOTLIGHT 03 / 03 // 自由推圖＋防斷簽',
      title: '死海探索星圖 & 每晚雙副官提醒',
      body: '想再玩落去賺雙倍信用點同打領主 Boss 就入「死海探索星圖」！順便開埋左側「🔔 每晚提醒」，20:00 萊拉同 21:30 凱爾就會溫馨提你防斷簽。',
    },
  ];

  const current = steps[stepIdx] || steps[0];

  const measureTarget = () => {
    if (!open) return;
    const el = document.querySelector(current.selector) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const r = el.getBoundingClientRect();
      setRect(r);
    } else {
      setRect(null);
    }
  };

  useLayoutEffect(() => {
    if (!open) return;
    const t1 = setTimeout(measureTarget, 80);
    const t2 = setTimeout(measureTarget, 340);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, stepIdx]);

  useEffect(() => {
    if (!open) setStepIdx(0);
  }, [open]);

  if (!open) return null;

  const pad = 6;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;

  const hole = rect
    ? {
        top: Math.max(4, rect.top - pad),
        left: Math.max(4, rect.left - pad),
        width: Math.min(vw - 8, rect.width + pad * 2),
        height: Math.min(vh - 8, rect.height + pad * 2),
      }
    : null;

  // 若目標喺畫面下半部，說明卡放上面；否則放下面，避免喺細手機遮住或出界
  const placeCardAbove = hole ? hole.top > vh * 0.48 : false;

  const StepIcon = stepIdx === 0 ? Sparkles : stepIdx === 1 ? Zap : Compass;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[92] pointer-events-auto">
        {/* 挖空聚光燈遮罩（用巨大 box-shadow 實現超順暢精準開洞！） */}
        {hole ? (
          <motion.div
            key={current.id}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              top: hole.top,
              left: hole.left,
              width: hole.width,
              height: hole.height,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            style={{
              position: 'fixed',
              boxShadow: '0 0 0 9999px rgba(2, 6, 14, 0.80)',
              borderRadius: '4px',
            }}
            className="pointer-events-none border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.65)]"
          >
            <div className="absolute inset-0 border border-cyan-300/70 animate-ping opacity-35" />
          </motion.div>
        ) : (
          <div className="fixed inset-0 bg-black/80" />
        )}

        {/* 讓目標區域可以直接被點擊（例如第 1 步直接撳真「招募終端」按鈕） */}
        {hole && current.onAction && (
          <button
            type="button"
            onClick={current.onAction}
            style={{
              position: 'fixed',
              top: hole.top,
              left: hole.left,
              width: hole.width,
              height: hole.height,
            }}
            className="z-20 cursor-pointer bg-transparent"
            aria-label={current.title}
          />
        )}

        {/* 浮動導覽氣泡卡（外層固定置中容器，避免 Framer Motion y 動畫覆蓋 translateX！） */}
        <div
          style={{
            position: 'fixed',
            left: 12,
            right: 12,
            ...(hole
              ? placeCardAbove
                ? { bottom: Math.min(vh - 220, Math.max(16, vh - hole.top + 14)) }
                : { top: Math.min(vh - 240, Math.max(16, hole.top + hole.height + 14)) }
              : { top: '32%' }),
          }}
          className="z-30 flex justify-center pointer-events-none"
        >
        <motion.div
          key={`card_${current.id}`}
          initial={{ opacity: 0, y: placeCardAbove ? 12 : -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="pointer-events-auto w-full max-w-sm clip-chamfer brushed-steel border-t-4 border-amber-400 p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={navObj.img}
                alt={navObj.nameZh}
                className="w-10 h-10 object-cover object-top border border-amber-400/70 shrink-0 bg-slate-950"
              />
              <div className="min-w-0">
                <div className="font-tech text-[9px] tracking-[0.2em] text-amber-300 font-black flex items-center gap-1">
                  <StepIcon className="w-3 h-3 shrink-0" /> {current.badge}
                </div>
                <h3 className="font-display text-sm font-black text-white mt-0.5 leading-snug">
                  {current.title}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={finishTour}
              className="text-slate-400 hover:text-white p-1 shrink-0"
              aria-label="Skip Tour"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">{current.body}</p>

          <div className="flex items-center gap-2 pt-0.5">
            {current.actionLabel && current.onAction && (
              <button
                type="button"
                onClick={current.onAction}
                className="clip-chamfer-sm flex-1 bg-gradient-to-r from-amber-400 to-orange-400 py-2.5 px-3 font-display text-[11px] font-black text-slate-950 tracking-wider hover:brightness-110 transition"
              >
                {current.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                audioEngine.playSfx('ui_tab');
                if (stepIdx + 1 < steps.length) {
                  setStepIdx((s) => s + 1);
                } else {
                  finishTour();
                }
              }}
              className={`clip-chamfer-sm py-2.5 px-3.5 font-display text-[11px] font-black tracking-wider inline-flex items-center justify-center gap-1 transition ${
                current.actionLabel
                  ? 'border border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                  : 'flex-1 bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              {stepIdx + 1 < steps.length ? (
                <>
                  下一步 <ArrowRight className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> 開始作戰！
                </>
              )}
            </button>
          </div>
        </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
};
