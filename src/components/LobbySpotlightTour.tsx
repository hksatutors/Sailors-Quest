import React, { useEffect, useLayoutEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Compass, Rocket, Sparkles, Users, X, Zap } from 'lucide-react';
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
  icon: 'gacha' | 'operators' | 'starmap' | 'daily';
  actionLabel?: string;
  onAction?: () => void;
  forceActionOnly?: boolean;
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
 * - Phase A (`gacha_prompt`)：強制帶新玩家去「招募終端」走一次完整躍遷＋3D翻牌抽卡！
 * - Phase B (`lobby_tour`)：抽完卡返艦橋，依序介紹「幹員編成」➔「探索星圖＆每晚提醒」➔「今日值班令」並直接出發過第一關！
 */
export const LobbySpotlightTour: React.FC<{
  open: boolean;
  onClose: () => void;
  onLaunchFirstMission: () => void;
}> = ({ open, onClose, onLaunchFirstMission }) => {
  const { user, navigatorId, guidedTourPhase, setGuidedTourPhase, setView } = useGameStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const navObj = NAVIGATORS[navigatorId];
  const isForcedFirstRun = user ? !hasDoneLobbyTour(user.studentId) : false;

  const finishTour = () => {
    haptics.tap();
    audioEngine.playSfx('click');
    if (user) markLobbyTourDone(user.studentId);
    setStepIdx(0);
    onClose();
  };

  const enterGuidedGacha = () => {
    haptics.critical();
    audioEngine.playSfx('dossier_open');
    setGuidedTourPhase('gacha_pull');
    setView('gacha');
  };

  const launchFirstMissionNow = () => {
    haptics.critical();
    audioEngine.playSfx('boss_alarm');
    if (user) markLobbyTourDone(user.studentId);
    setStepIdx(0);
    onClose();
    onLaunchFirstMission();
  };

  const gachaPromptSteps: TourStepConfig[] = [
    {
      id: 'gacha_mandatory',
      selector: '[data-tour="nav-gacha"]',
      badge: '新手引導 1/3 // 強制首抽儀式',
      title: '先去招募你嘅第一位新幹員！',
      body: '啱啱演練獲贈 +150 CR（單抽 100 CR）！跟住聚光燈進入「招募終端」完成你嘅第一次躍遷＋3D 翻牌招募，抽完我哋即刻返嚟認識艦橋並出擊第一關！',
      icon: 'gacha',
      actionLabel: '✨ 前往招募終端（開始首抽）➔',
      onAction: enterGuidedGacha,
      forceActionOnly: true,
    },
  ];

  const lobbyTourSteps: TourStepConfig[] = [
    {
      id: 'operators',
      selector: '[data-tour="nav-operators"]',
      badge: '新手引導 2/3 // 認識艦橋 (1/3)',
      title: '幹員編成 & 隊長技能光環',
      body: '啱啱抽到嘅新幹員全部入咗「幹員編成」！將 SSR 放 1 號位做隊長可以開啟全隊光環，實戰儲滿 SP 仲可以直接點擊放技能幫你破題！',
      icon: 'operators',
    },
    {
      id: 'starmap',
      selector: '[data-tour="starmap-cta"]',
      badge: '新手引導 2/3 // 認識艦橋 (2/3)',
      title: '死海探索星圖 & 每晚防斷簽提醒',
      body: '平時想刷多啲信用點換中心禮物、挑戰隨機事件同領主 Boss 就入「死海探索星圖」；亦可以開左側「🔔 每晚提醒」，由萊拉同凱爾每晚提你防斷簽！',
      icon: 'starmap',
    },
    {
      id: 'daily_launch',
      selector: '[data-tour="daily-shift"]',
      badge: '新手引導 3/3 // 正式初陣出擊！',
      title: '每日 3 分鐘：今日值班令',
      body: '每日打開 App 只需要 3 分鐘，打通「今日值班令」就會自動蓋今日紅印兼賺大量經驗同信用點！依家即刻出發，親手過你嘅第一場正式關卡！',
      icon: 'daily',
      actionLabel: '🚀 即刻出擊！完成第一關執勤 ➔',
      onAction: launchFirstMissionNow,
      forceActionOnly: isForcedFirstRun,
    },
  ];

  const steps = guidedTourPhase === 'gacha_prompt' ? gachaPromptSteps : lobbyTourSteps;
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
  }, [open, stepIdx, guidedTourPhase]);

  useEffect(() => {
    setStepIdx(0);
  }, [open, guidedTourPhase]);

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

  const StepIcon =
    current.icon === 'gacha'
      ? Sparkles
      : current.icon === 'operators'
      ? Users
      : current.icon === 'starmap'
      ? Compass
      : Zap;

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
              boxShadow: '0 0 0 9999px rgba(2, 6, 14, 0.82)',
              borderRadius: '4px',
            }}
            className="pointer-events-none border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.65)]"
          >
            <div className="absolute inset-0 border border-cyan-300/70 animate-ping opacity-35" />
          </motion.div>
        ) : (
          <div className="fixed inset-0 bg-black/80" />
        )}

        {/* 讓目標區域可以直接被點擊（例如直接撳「招募終端」或「今日值班令」） */}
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
              {!isForcedFirstRun && !current.forceActionOnly && (
                <button
                  type="button"
                  onClick={finishTour}
                  className="text-slate-400 hover:text-white p-1 shrink-0"
                  aria-label="Skip Tour"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">{current.body}</p>

            <div className="flex items-center gap-2 pt-0.5">
              {current.actionLabel && current.onAction && (
                <button
                  type="button"
                  onClick={current.onAction}
                  className="clip-chamfer-sm flex-1 bg-gradient-to-r from-amber-400 to-orange-400 py-2.5 px-3 font-display text-[11px] font-black text-slate-950 tracking-wider hover:brightness-110 transition inline-flex items-center justify-center gap-1"
                >
                  {current.id === 'daily_launch' && <Rocket className="w-3.5 h-3.5 shrink-0" />}
                  {current.actionLabel}
                </button>
              )}

              {!current.forceActionOnly && (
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
                    '完成導覽'
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
};
