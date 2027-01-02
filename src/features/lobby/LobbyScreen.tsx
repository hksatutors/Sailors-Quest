import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coffee,
  Compass,
  Gift,
  GraduationCap,
  Headphones,
  LogOut,
  Music,
  Radio,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Trophy,
  Users,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { AmbientLightMotes } from '../../components/AmbientHudFx';
import { DailyCheckInModal, getTodayDateKeyHK, shouldAutoOpenDailyCheckIn } from '../../components/DailyCheckInModal';
import { LobbySpotlightTour } from '../../components/LobbySpotlightTour';
import { PushReminderModal } from '../../components/PushReminderModal';
import { RollingNumber } from '../../components/RollingNumber';
import {
  shouldShowUpdateNotice,
  UpdateNoticeModal,
} from '../../components/UpdateNoticeModal';
import { getCurrentPushSubscription } from '../../utils/pushNotifications';
import {
  calculateRank,
  FACTION_META,
  getOperatorDisplayUrl,
  MEDIA_ASSETS,
  NAVIGATORS,
} from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import { useParallax } from '../../utils/useParallax';

/**
 * 🚢 N.O.A.H. 艦橋主控大廳（《明日方舟：終末地》全屏看板＋不對稱機能 HUD）
 * 徹底告別「一格格圓角 AI 卡片」，讓全屏動態場景與高清看板幹員成為畫面主角！
 */
export const LobbyScreen: React.FC = () => {
  const {
    user,
    inventory,
    sectors,
    urgentSummary,
    progress,
    liveEvents,
    silentCommuteMode,
    navigatorId,
    pendingLobbyTour,
    guidedTourPhase,
    setView,
    startLobbyTour,
    dismissLobbyTour,
    toggleSilentCommuteMode,
    toggleNavigator,
    launchMission,
    updateCoinsAndExp,
    setCoinsExact,
    refreshUserProfile,
    showToast,
    logout,
  } = useGameStore();

  const [bgmOn, setBgmOn] = useState(false);
  const [navQuote, setNavQuote] = useState(NAVIGATORS[navigatorId].quotes[0]);
  const [opSpeech, setOpSpeech] = useState<string | null>(null);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteSent, setDeleteSent] = useState(false);
  const [quickBossToggle, setQuickBossToggle] = useState(false);
  const [overdriveExpToggle, setOverdriveExpToggle] = useState(false);
  const [showQuickStations, setShowQuickStations] = useState(false);
  const [showUpdateNotice, setShowUpdateNotice] = useState(false);
  const [showDailyCheckIn, setShowDailyCheckIn] = useState(false);
  const [showPushModal, setShowPushModal] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const parallax = useParallax();

  // 切換雙副官（萊拉／凱爾）時即時同步對應角色台詞！
  useEffect(() => {
    setNavQuote(NAVIGATORS[navigatorId].quotes[0]);
  }, [navigatorId]);

  // 每次返回艦橋自動於背景同步最新雲端玩家數值（信用點、EXP、每日值班令鎖定狀態，免重新登入！）
  useEffect(() => {
    if (!user || user.isGuest) return;
    void refreshUserProfile();
  }, [user?.studentId, user?.isGuest, refreshUserProfile]);

  // 避免四連彈窗疲勞：整個新手引導（首抽 ➔ 艦橋導覽 ➔ 首戰）期間絕不自動彈出公告／每日簽到打斷教學！
  useEffect(() => {
    if (!user) return;
    getCurrentPushSubscription().then((sub) => setPushSubscribed(Boolean(sub)));
    if (pendingLobbyTour || guidedTourPhase !== 'none') return;
    if (shouldShowUpdateNotice(user.studentId)) {
      const t = setTimeout(() => setShowUpdateNotice(true), 350);
      return () => clearTimeout(t);
    }
    if (shouldAutoOpenDailyCheckIn(user.studentId)) {
      const t = setTimeout(() => setShowDailyCheckIn(true), 450);
      return () => clearTimeout(t);
    }
  }, [user?.studentId, pendingLobbyTour, guidedTourPhase]);

  if (!user) return null;

  const rank = calculateRank(user.totalExp);
  const expSpan = Math.max(1, rank.nextExp - rank.minExp);
  const expToNextRank = Math.max(0, rank.nextExp - user.totalExp);
  const rankPct = rank.level >= 13 ? 100 : Math.min(100, Math.max(6, Math.round(((user.totalExp - rank.minExp) / expSpan) * 100)));
  const canSinglePull = user.coins >= 100;
  const canTenPull = user.coins >= 900;
  const coinsGoalText = canTenPull
    ? '夠錢 10 連抽！'
    : canSinglePull
    ? `夠單抽・差 ${900 - user.coins} CR 十連`
    : `差 ${100 - user.coins} CR 免費招募`;

  const featuredOp = inventory.find((o) => o.cardId === progress.featuredOperatorId) || inventory[0] || null;
  const featuredTrust = featuredOp ? progress.operatorTrust[featuredOp.cardId] : null;
  const featuredImg = getOperatorDisplayUrl(featuredOp, progress.featuredSkinId);

  const todayStr = getTodayDateKeyHK();
  const checkedInToday = progress.attendance.dates.includes(todayStr);
  const dailyShiftDoneToday =
    Boolean(user.dailyShiftDoneToday) ||
    user.dailyShiftDate === todayStr ||
    progress.attendance.dailyShiftDate === todayStr;
  const navObj = NAVIGATORS[navigatorId];

  const handleTapFeaturedOp = () => {
    audioEngine.playSfx('click');
    const lines = [
      `「艦長，今日嘅 3 分鐘神經同步準備好未？我嘅【${featuredOp?.activeSkill || '技能'}】隨時待命！」`,
      `「死海網域仲有 ${sectors.length} 個扇區等我哋收復，今日推進多一格啦！」`,
      `「帶我出戰提升信賴度（目前 Lv.${featuredTrust?.level || 1}），就可以解鎖我嘅特典造型喎！」`,
    ];
    const line = lines[Math.floor(Math.random() * lines.length)];
    setOpSpeech(line);
    setTimeout(() => setOpSpeech(null), 4200);
  };

  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setPromoLoading(true);
    const res = await apiClient.redeemPromoCode(user.studentId, promoCode.trim(), Boolean(user.isGuest));
    setPromoLoading(false);
    if (res.success) {
      audioEngine.playSfx('clear');
      if (res.remainingCoins !== undefined) setCoinsExact(res.remainingCoins);
      else updateCoinsAndExp(res.rewardCoins || 150, 0);
      showToast(`📦 課堂空投成功！+${res.rewardCoins} 信用點！`);
      setPromoCode('');
      setShowPromoModal(false);
    } else {
      audioEngine.playSfx('wrong');
      showToast(res.message || '密令無效', true);
    }
  };

  const handleDeleteAccountRequest = async () => {
    if (!window.confirm('確定要提交「刪除帳號與學習紀錄」申請嗎？提交後中心導師將於 7 個工作天內處理。')) return;
    await apiClient.reportQuestionIssue({
      studentId: user.studentId,
      studentName: user.name,
      missionType: 'ACCOUNT_COMPLIANCE',
      badgeType: 'STORE_COMPLIANCE',
      questionId: 'DELETE_ACCOUNT',
      questionText: 'User submitted in-app account deletion request',
      targetAnswer: '',
      issueType: 'DELETE_ACCOUNT_REQUEST',
      note: deleteReason.trim() || '用戶主動申請刪除帳號',
      isGuest: Boolean(user.isGuest),
    });
    setDeleteSent(true);
    showToast('✅ 刪除帳號申請已記錄。');
  };

  const handleQuickDailyShift = () => {
    if (dailyShiftDoneToday) {
      audioEngine.playSfx('click');
      showToast('✅ 今日值班令已完成（每日限 1 次）！明日 00:00 重置，請繼續探索「死海星圖」各戰區！');
      return;
    }
    audioEngine.playSfx('click');
    const candidates: Array<{
      mode: 'vocab' | 'grammar' | 'listening';
      sector: (typeof sectors)[number];
      moduleFilter: string;
    }> = [];
    sectors.forEach((sec) => {
      if (sec.vocabCount > 0 || sec.vocabModules.length > 0) {
        candidates.push({ mode: 'vocab', sector: sec, moduleFilter: sec.vocabModules[0] || '' });
      }
      if (sec.grammarCount > 0 || sec.grammarModules.length > 0) {
        candidates.push({ mode: 'grammar', sector: sec, moduleFilter: sec.grammarModules[0] || '' });
      }
      if (!silentCommuteMode && (sec.listeningCount > 0 || sec.listeningModules.length > 0)) {
        candidates.push({ mode: 'listening', sector: sec, moduleFilter: sec.listeningModules[0] || '' });
      }
    });
    const seedStr = `${todayStr}_${user.studentId}`;
    let seedHash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      seedHash = (seedHash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const picked = candidates.length > 0 ? candidates[seedHash % candidates.length] : null;
    const targetSector = picked?.sector || sectors[0];
    const targetMode = picked?.mode || 'vocab';
    launchMission({
      mode: targetMode,
      sector: targetSector,
      nodeId: targetSector ? `${targetSector.sectorId}_daily_${todayStr}` : `daily_shift_${todayStr}`,
      moduleFilter: picked?.moduleFilter || targetSector?.vocabModules[0] || '',
      storyIntro: targetSector?.arc?.openingBriefing,
      isDailyShift: true,
    });
  };

  const handleLaunchUrgent = () => {
    audioEngine.playSfx('boss_alarm');
    launchMission({
      mode: silentCommuteMode ? 'grammar' : 'vocab',
      isUrgentNemesis: true,
      coinBonusMult: 1.5,
      storyIntro: '⚠️ 巴別塔病毒反撲急件！清算宿敵可享 2x 信用點！',
    });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040912] flex flex-col justify-between">
      {/* === 1. 全屏動態背景層（2.5D 微視差深度） === */}
      <video
        autoPlay
        loop
        muted
        playsInline
        style={{
          transform: `translate3d(${parallax.x * -8}px, ${parallax.y * -6}px, 0) scale(1.04)`,
        }}
        className="fixed inset-0 h-full w-full object-cover opacity-50 pointer-events-none transition-transform duration-150 ease-out"
        src={MEDIA_ASSETS.videos.lobby}
      />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />
      <AmbientLightMotes tone="cyan" />
      <LobbySpotlightTour
        open={pendingLobbyTour && (guidedTourPhase === 'gacha_prompt' || guidedTourPhase === 'lobby_tour')}
        onClose={() => {
          dismissLobbyTour();
        }}
        onLaunchFirstMission={handleQuickDailyShift}
      />
      <UpdateNoticeModal
        open={showUpdateNotice}
        onClose={() => {
          setShowUpdateNotice(false);
          if (user && shouldAutoOpenDailyCheckIn(user.studentId)) {
            setTimeout(() => setShowDailyCheckIn(true), 260);
          }
        }}
      />
      <DailyCheckInModal open={showDailyCheckIn} onClose={() => setShowDailyCheckIn(false)} />
      <PushReminderModal
        open={showPushModal}
        onClose={() => setShowPushModal(false)}
        onStatusChange={(ok) => setPushSubscribed(ok)}
      />
      <div className="fixed inset-0 bg-gradient-to-r from-[#040912]/80 via-transparent to-[#040912]/90 pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-t from-[#03070f] via-transparent to-[#03070f]/75 pointer-events-none" />

      {/* 背景巨型陣營水紋與遙測環 */}
      <div className="pointer-events-none fixed left-4 top-16 font-display text-[96px] sm:text-[150px] font-black tracking-widest text-cyan-400/[0.05] leading-none select-none">
        {featuredOp?.factionKey || 'NOAH'}
      </div>

      {/* === 2. 100% 高清無遮擋駐艦看板幹員（2.5D 景深層！） === */}
      <div
        onClick={handleTapFeaturedOp}
        style={{
          transform: `translate3d(${parallax.x * 14}px, ${parallax.y * 8}px, 0)`,
        }}
        className="fixed inset-y-0 left-[-6%] sm:left-[4%] md:left-[10%] w-[82vw] sm:w-[460px] flex items-end justify-center z-10 cursor-pointer group transition-transform duration-150 ease-out"
      >
        <img
          src={featuredImg}
          alt={featuredOp?.nameZh || 'Operator'}
          className="h-[78vh] sm:h-[84vh] w-auto object-contain object-bottom animate-breathe drop-shadow-[0_14px_38px_rgba(0,229,255,0.28)] group-hover:brightness-105 transition"
        />
      </div>

      {/* === 3. 頂部極簡浮動 HUD 列 === */}
      <header className="relative z-30 shrink-0 px-4 pt-3 pb-2 safe-top flex items-start justify-between gap-2">
        {/* 左上：艦長階級徽章（無沉重卡片框） */}
        <div className="bg-black/45 backdrop-blur-md border-l-[3px] border-cyan-400 pl-3 pr-4 py-1.5">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-black text-amber-300">LV.{rank.level}</span>
            <span className="text-sm font-black text-white tracking-wide">{user.name}</span>
            <span className="text-[10px] font-tech text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5">
              {progress.equippedTitle}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-slate-300">{rank.icon} {rank.title}</span>
            <div className="w-24 h-1 bg-white/15 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-cyan-400 to-amber-300" style={{ width: `${rankPct}%` }} />
            </div>
            <span className="text-[10px] font-tech text-amber-300">🔥{progress.attendance.streak}D</span>
          </div>
        </div>

        {/* 右上：信用點與快捷控制鍵 */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              audioEngine.playSfx('ui_tab');
              setView('shop');
            }}
            className="clip-chamfer-sm bg-black/60 backdrop-blur-md border border-amber-400/50 px-3 py-1.5 font-display text-xs font-black text-amber-300 tracking-wider hover:bg-amber-400/15 transition"
          >
            CR <RollingNumber value={user.coins} />
          </button>
          <button
            onClick={toggleSilentCommuteMode}
            title="靜音通勤模式"
            className={`p-2 backdrop-blur-md border transition ${
              silentCommuteMode
                ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                : 'border-white/15 bg-black/50 text-cyan-300'
            }`}
          >
            {silentCommuteMode ? <VolumeX className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setBgmOn(audioEngine.toggleBgm())}
            title="背景音樂"
            className={`p-2 backdrop-blur-md border transition ${
              bgmOn ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200' : 'border-white/15 bg-black/50 text-slate-400'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowSettingsModal(true)}
            title="設定與帳號合規"
            className="p-2 backdrop-blur-md border border-white/15 bg-black/50 text-slate-300"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 🎯 推進微目標進度帶（差少少升級／抽卡鉤子，低噪單行） */}
      <div className="relative z-30 shrink-0 px-4 pb-1 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx('ui_tab');
            setView('gacha');
          }}
          className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-tech font-bold text-amber-200 hover:border-amber-300 transition"
        >
          <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
          <span>{coinsGoalText}</span>
        </button>
        {rank.level < 13 && (
          <span className="inline-flex items-center gap-1 bg-black/45 backdrop-blur-md border border-cyan-400/25 px-2.5 py-0.5 text-[10px] font-tech text-cyan-200/90">
            ⬆ 距 LV.{rank.level + 1} 差 {expToNextRank} EXP
          </span>
        )}
        {liveEvents.length > 0 && (
          <button
            onClick={() => setShowPromoModal(true)}
            className="inline-flex items-center gap-1.5 bg-cyan-500/15 backdrop-blur-md border-l-2 border-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-cyan-100 hover:bg-cyan-500/25"
          >
            <span>🎉 {liveEvents[0].title}</span>
          </button>
        )}
      </div>

      {/* === 4. 中段不對稱核心區：手機可獨立滑動防裁切，永遠保留底部導覽列！ === */}
      <div className="relative z-20 flex-1 min-h-0 overflow-y-auto px-4 pb-3 max-w-4xl w-full mx-auto">
        <div className="min-h-full flex flex-col justify-end">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 w-full">
          {/* 左側：浮動對話氣泡＋雙副官語音條＋看板名牌 */}
          <div className="pointer-events-auto space-y-2 max-w-sm">
            <AnimatePresence>
              {opSpeech && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="clip-chamfer-sm bg-[#061324]/90 backdrop-blur-lg border-l-2 border-amber-400 px-3.5 py-2 text-xs text-white shadow-xl"
                >
                  {opSpeech}
                </motion.div>
              )}
            </AnimatePresence>

            {/* 看板角色標籤 + 換裝按鈕 */}
            {featuredOp && (
              <div className="inline-flex items-center gap-2 bg-black/55 backdrop-blur-md border-l-2 border-cyan-400 px-3 py-1">
                <span className="text-xs font-black text-white">
                  {FACTION_META[featuredOp.factionKey].icon} {featuredOp.nameZh}
                </span>
                <span className="text-[10px] font-tech text-pink-300">TRUST LV.{featuredTrust?.level || 1}</span>
                <button
                  onClick={() => setView('operators')}
                  className="text-[10px] font-tech text-cyan-300 underline underline-offset-2 ml-1"
                >
                  換裝
                </button>
              </div>
            )}

            {/* 雙副官（萊拉／凱爾）極簡通訊條 */}
            <div
              onClick={() => {
                const q = audioEngine.playNavigatorClip(navigatorId, undefined, Boolean(user.isGuest));
                setNavQuote(q);
              }}
              className="cursor-pointer bg-black/65 backdrop-blur-md border border-white/10 border-l-2 border-l-amber-400 p-2.5 flex items-center gap-2.5 hover:bg-black/80 transition"
            >
              <img
                src={navObj.img}
                alt={navObj.nameZh}
                className="w-11 h-11 object-cover object-top border border-amber-400/60 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-tech text-[10px] text-amber-300 font-bold">{navObj.nameZh}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleNavigator();
                    }}
                    className="font-tech text-[9px] text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5"
                  >
                    ⇄ 切換
                  </button>
                </div>
                <div className="text-[11px] text-slate-100 leading-snug line-clamp-1 mt-0.5">&ldquo;{navQuote.en}&rdquo;</div>
                <div className="text-[10px] text-slate-400 truncate">{navQuote.zh}</div>
              </div>
            </div>

            {/* 每日值班微條：補給＋空投密令＋每晚提醒＋保護罩 */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  audioEngine.playSfx('click');
                  setShowDailyCheckIn(true);
                }}
                className="bg-amber-400/15 backdrop-blur-md border border-amber-400/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 flex items-center gap-1 hover:bg-amber-400/25"
              >
                <Gift className="w-3.5 h-3.5" /> 每日簽到
              </button>
              <button
                onClick={() => setShowPromoModal(true)}
                className="bg-cyan-500/15 backdrop-blur-md border border-cyan-400/50 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 flex items-center gap-1 hover:bg-cyan-500/25"
              >
                <Sparkles className="w-3.5 h-3.5" /> 空投密令
              </button>
              <button
                onClick={() => {
                  audioEngine.playSfx('click');
                  setShowPushModal(true);
                }}
                className={`backdrop-blur-md border px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 transition ${
                  pushSubscribed
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                }`}
              >
                <Bell className="w-3.5 h-3.5" /> {pushSubscribed ? '提醒已開' : '每晚提醒'}
              </button>
              <div className="bg-black/55 backdrop-blur-md border border-white/10 px-2 py-1.5 text-[10px] font-tech text-sky-300 flex items-center gap-1">
                <Shield className="w-3 h-3" /> x{progress.attendance.freezeRemaining}
              </div>
            </div>
          </div>

          {/* 右側：《明日方舟》風格斜切機能主行動排板（視覺分層降噪） */}
          <div className="pointer-events-auto w-full sm:w-72 space-y-2">
            {/* 主力出擊：死海分岔星圖 */}
            <motion.button
              data-tour="starmap-cta"
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                audioEngine.playSfx('click');
                setView('starmap');
              }}
              className="clip-chamfer w-full text-left bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-300 p-0.5 shadow-[0_0_32px_rgba(0,229,255,0.3)] group"
            >
              <div className="clip-chamfer bg-[#061526]/95 px-4 py-3 flex items-center justify-between group-hover:bg-[#081d34] transition">
                <div>
                  <div className="font-tech text-[10px] tracking-[0.22em] text-cyan-300 font-bold flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" /> DEADNET DEPLOY
                  </div>
                  <div className="font-display text-lg sm:text-xl font-black text-white tracking-wide mt-0.5">
                    死海探索星圖
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {sectors.length} 個班級戰區 • 分岔航道與領主戰
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-cyan-300 group-hover:translate-x-1 transition" />
              </div>
            </motion.button>

            {/* 雙聯斜切副行動：今日 3 分鐘值班（每日限 1 次，做完即鎖定防刷分！）＋ 每週重案組懸案 */}
            <div className="grid grid-cols-2 gap-2">
              <button
                data-tour="daily-shift"
                onClick={handleQuickDailyShift}
                aria-disabled={dailyShiftDoneToday}
                className={`clip-chamfer-sm text-left backdrop-blur-md border-l-[3px] px-3 py-2.5 transition flex items-center justify-between gap-2 ${
                  dailyShiftDoneToday
                    ? 'bg-emerald-950/55 border-emerald-400/70 opacity-75 cursor-not-allowed'
                    : !checkedInToday
                    ? 'bg-[#071a20]/92 border-amber-400 ring-1 ring-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.22)] hover:bg-emerald-950/60'
                    : 'bg-[#071a20]/92 border-emerald-400 hover:bg-emerald-950/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-tech text-[9px] text-emerald-300 tracking-wider flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-300" /> {dailyShiftDoneToday ? '🔒 1/1 已鎖定' : '推薦・每日限1次'}
                  </div>
                  <div className="text-sm font-black text-white mt-0.5">今日值班令</div>
                  <div className="text-[10px] text-emerald-200/80">
                    {dailyShiftDoneToday ? '已完成・明日00:00重置' : '隨機輪換・打1關蓋印'}
                  </div>
                </div>
                {/* 今日 3 分鐘習慣目標進度環 */}
                <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                  <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(16,185,129,0.2)" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke={dailyShiftDoneToday ? '#34d399' : '#fbbf24'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray="88"
                      strokeDashoffset={dailyShiftDoneToday ? 0 : 66}
                    />
                  </svg>
                  <span className="absolute font-tech text-[9px] font-black text-white">
                    {dailyShiftDoneToday ? '✓' : '3M'}
                  </span>
                </div>
              </button>

              <button
                onClick={() => {
                  audioEngine.playSfx('dossier_open');
                  setView('weekly_bounty');
                }}
                className="clip-chamfer-sm text-left bg-[#1a1324]/90 backdrop-blur-md border-l-[3px] border-amber-400 px-3 py-2.5 hover:bg-amber-950/40 transition"
              >
                <div className="font-tech text-[9px] text-amber-300 tracking-wider flex items-center gap-1">
                  <ScrollText className="w-3 h-3" /> WEEKLY CASE
                </div>
                <div className="text-sm font-black text-white mt-0.5">重案組懸案</div>
                <div className="text-[10px] text-amber-200/75">搜證＋OBJECTION!</div>
              </button>
            </div>

            {/* 🆕 可收摺「快速指定單科練習 / 狂飆刷分」抽屜（令手機艦橋更清爽、招牌幹員唔被壓住！） */}
            <div className="bg-black/65 backdrop-blur-md border border-cyan-400/25">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('ui_tab');
                  setShowQuickStations((v) => !v);
                }}
                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Zap className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span className="font-tech text-[10px] text-cyan-200 font-bold tracking-wider truncate">
                    快速指定單科執勤 {overdriveExpToggle ? '· 🔥狂飆1.6x' : ''}{quickBossToggle ? ' · 💀領主戰' : ''}
                  </span>
                </div>
                {showQuickStations ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              <AnimatePresence>
                {showQuickStations && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-white/10"
                  >
                    <div className="p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-1 px-0.5">
                        <span className="font-tech text-[9px] text-slate-400">模式倍率切換：</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playSfx('click');
                              setOverdriveExpToggle((v) => !v);
                            }}
                            className={`font-tech text-[9px] font-black px-1.5 py-0.5 border transition ${
                              overdriveExpToggle
                                ? 'border-amber-400 bg-amber-400 text-slate-950'
                                : 'border-white/20 bg-white/5 text-amber-200/80'
                            }`}
                          >
                            {overdriveExpToggle ? '🔥 狂飆 1.6x EXP' : '⚡ 狂飆'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playSfx('click');
                              setQuickBossToggle((v) => !v);
                            }}
                            className={`font-tech text-[9px] font-black px-1.5 py-0.5 border transition ${
                              quickBossToggle
                                ? 'border-rose-400 bg-rose-500/30 text-rose-200'
                                : 'border-white/20 bg-white/5 text-slate-300'
                            }`}
                          >
                            {quickBossToggle ? '💀 領主戰' : '標準'}
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { mode: 'vocab' as const, Icon: Radio, title: '無線電求生', bossTitle: '生字領主', sub: '生字 VOCAB' },
                          { mode: 'grammar' as const, Icon: ShieldAlert, title: '閘口捉假員', bossTitle: '文法領主', sub: '文法 GRAMMAR' },
                          { mode: 'listening' as const, Icon: Coffee, title: '深夜調配室', bossTitle: '聆聽領主', sub: '聆聽 LISTENING' },
                        ].map((st) => {
                          const IconComp = st.Icon;
                          return (
                            <button
                              key={st.mode}
                              type="button"
                              onClick={() => {
                                audioEngine.playSfx(quickBossToggle ? 'boss_alarm' : 'click');
                                const firstSector = sectors[0];
                                launchMission({
                                  mode: st.mode,
                                  sector: firstSector,
                                  nodeId: `quick_${st.mode}_${quickBossToggle ? 'boss' : 'daily'}`,
                                  isBossNode: quickBossToggle,
                                  expBonusMult: (overdriveExpToggle ? 1.6 : 1.0) * (quickBossToggle ? 1.25 : 1.0),
                                  coinBonusMult: overdriveExpToggle ? 1.3 : 1.0,
                                });
                              }}
                              className={`py-2 px-1 text-center border transition active:scale-95 flex flex-col items-center ${
                                quickBossToggle
                                  ? 'border-rose-500/65 bg-rose-950/50 hover:bg-rose-900/55 text-rose-200'
                                  : overdriveExpToggle
                                  ? 'border-amber-400/60 bg-amber-950/35 hover:border-amber-300 text-amber-300'
                                  : 'border-cyan-400/30 bg-[#08192b]/85 hover:border-cyan-300 text-cyan-300'
                              }`}
                            >
                              <IconComp className="w-4 h-4" />
                              <div className="text-[11px] font-black text-white mt-1 leading-tight">
                                {quickBossToggle ? st.bossTitle : st.title}
                              </div>
                              <div className="font-tech text-[8px] text-amber-300/95 tracking-wider mt-0.5">
                                {quickBossToggle ? `BOSS · ${st.sub.split(' ')[0]}` : st.sub}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 宿敵復仇與退件急件條 */}
            <button
              onClick={handleLaunchUrgent}
              className="clip-chamfer-sm w-full bg-gradient-to-r from-rose-950/85 to-[#120814]/90 backdrop-blur-md border-l-[3px] border-rose-500 px-3.5 py-2 flex items-center justify-between hover:brightness-115 transition"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 animate-pulse" />
                <div className="text-left">
                  <div className="text-xs font-black text-white">宿敵清算＆退件急件箱</div>
                  <div className="text-[10px] font-tech text-rose-200/80">
                    NEMESIS {urgentSummary.nemesisTotal} • DUE {urgentSummary.dueTotal}
                  </div>
                </div>
              </div>
              <span className="font-tech text-[10px] font-black text-amber-300 bg-rose-500/25 px-2 py-0.5">
                2x CR
              </span>
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* === 5. 底部建築感極細機能導航列 === */}
      <nav className="relative z-30 shrink-0 border-t border-cyan-400/20 bg-[#040a14]/95 backdrop-blur-xl px-2 py-2 safe-bottom">
        <div className="max-w-3xl mx-auto grid grid-cols-6 gap-1">
          {[
            { id: 'operators' as const, label: '幹員編成', icon: Users, tour: 'nav-operators' },
            { id: 'gacha' as const, label: '招募終端', icon: Sparkles, tour: 'nav-gacha', badge: canTenPull ? '10x' : canSinglePull ? '●' : undefined },
            { id: 'archive' as const, label: '急救圖鑑', icon: BookOpen },
            { id: 'achievements' as const, label: '勳章分享', icon: Award },
            { id: 'shop' as const, label: '補給站', icon: Store },
            { id: 'leaderboard' as const, label: '排行榜', icon: Trophy },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                data-tour={item.tour}
                onClick={() => {
                  audioEngine.playSfx('click');
                  setView(item.id);
                }}
                className="relative flex flex-col items-center justify-center py-1 text-slate-300 hover:text-cyan-300 transition group"
              >
                {item.badge && (
                  <span className="absolute top-0 right-1.5 px-1 rounded-full bg-amber-400 text-slate-950 font-tech text-[8px] font-black leading-tight animate-pulse">
                    {item.badge}
                  </span>
                )}
                <Icon className="w-4 h-4 mb-0.5 group-hover:-translate-y-0.5 transition" />
                <span className="text-[10px] font-bold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 📦 課堂空投密令 Modal */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-sm border border-cyan-400/50 bg-[#081526] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-black text-cyan-300 tracking-wider">CLASS AIRDROP // 課堂密令</h3>
              <button onClick={() => setShowPromoModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 mb-3">
              輸入導師於堂上派發的核心英文生字密令，立即領取全班空投信用點！
            </p>
            <form onSubmit={handleRedeemPromo} className="space-y-3">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="例如：NOAH2026 或堂上核心生字"
                className="w-full border-b-2 border-cyan-400/50 bg-slate-950 px-3.5 py-3 text-sm font-tech uppercase tracking-widest text-white focus:border-cyan-300 focus:outline-none"
              />
              <button
                type="submit"
                disabled={promoLoading}
                className="clip-chamfer-sm w-full bg-cyan-400 py-3 text-xs font-display font-black tracking-widest text-slate-950"
              >
                {promoLoading ? 'VERIFYING...' : 'CLAIM AIRDROP // 領取空投'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ⚙️ 系統設定與 Store 合規 Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-sm border border-slate-700 bg-[#081322] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-black text-white tracking-wider">SYSTEM &amp; COMPLIANCE</h3>
              <button onClick={() => setShowSettingsModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-l-2 border-cyan-400 bg-slate-950/70 pl-3 py-2 text-xs space-y-1 font-tech">
              <div className="text-slate-400">ID: <span className="text-white">{user.studentId}</span></div>
              <div className="text-slate-400">CLASS: <span className="text-cyan-300">{user.class || 'GENERAL'}</span></div>
              <div className="text-slate-400">MODE: <span className="text-amber-300">{user.isGuest ? 'GUEST DEMO' : 'REGISTERED'}</span></div>
            </div>

            <button
              onClick={() => {
                audioEngine.playSfx('click');
                setShowSettingsModal(false);
                setShowUpdateNotice(true);
              }}
              className="w-full border border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 py-2.5 text-xs font-bold text-amber-200 flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-4 h-4 text-amber-300" /> 查看 3.0 系統更新公告
            </button>

            <button
              onClick={() => {
                audioEngine.playSfx('click');
                setShowSettingsModal(false);
                setView('onboarding');
              }}
              className="w-full border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 py-2.5 text-xs font-bold text-cyan-200 flex items-center justify-center gap-2 transition"
            >
              <GraduationCap className="w-4 h-4 text-cyan-300" /> 重溫 3.0 實戰演練導覽
            </button>

            <button
              onClick={() => {
                audioEngine.playSfx('click');
                setShowSettingsModal(false);
                startLobbyTour();
              }}
              className="w-full border border-white/20 bg-white/5 hover:bg-white/10 py-2 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 transition"
            >
              <Compass className="w-4 h-4 text-amber-300" /> 重看艦橋聚光燈指引
            </button>

            <button
              onClick={() => {
                setShowSettingsModal(false);
                logout();
              }}
              className="w-full border border-slate-600 bg-slate-800/70 py-2.5 text-xs font-bold text-white flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> 登出帳號
            </button>

            <div className="border-l-2 border-rose-500 bg-rose-950/25 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-rose-400">
                <Trash2 className="w-4 h-4" /> 刪除帳號與個人資料申請
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                依 App Store / Google Play 規範，提交後中心行政人員將於 7 個工作天內永久清除你的帳號與學習紀錄。
              </p>
              {deleteSent ? (
                <div className="text-xs font-bold text-emerald-400">✅ 申請已送出並記錄於系統。</div>
              ) : (
                <>
                  <input
                    type="text"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="備註原因（選填）"
                    className="w-full border border-rose-500/35 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    onClick={handleDeleteAccountRequest}
                    className="w-full border border-rose-500 bg-rose-500/20 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/35"
                  >
                    提交刪除帳號申請
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
