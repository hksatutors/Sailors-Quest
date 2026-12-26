import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Gift, Shield, Sparkles, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { audioEngine } from '../audio/audioEngine';
import { NAVIGATORS } from '../config/assets';
import { useGameStore } from '../stores/useGameStore';
import { haptics } from '../utils/haptics';

const SEVEN_DAY_TRACK = [
  { day: 1, reward: 80, label: '80 CR', tag: 'SYNC' },
  { day: 2, reward: 100, label: '100 CR', tag: 'SYNC' },
  { day: 3, reward: 120, label: '120 CR', tag: 'BOOST' },
  { day: 4, reward: 140, label: '140 CR', tag: 'SYNC' },
  { day: 5, reward: 160, label: '160 CR', tag: 'FREEZE', bonusFreeze: true },
  { day: 6, reward: 180, label: '180 CR', tag: 'SYNC' },
  { day: 7, reward: 300, label: '300 CR', tag: 'JACKPOT', isJackpot: true },
];

export function getTodayDateKeyHK(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function hasClaimedDailyToday(studentId: string): boolean {
  try {
    return localStorage.getItem(`noah3_daily_claimed_${studentId}`) === getTodayDateKeyHK();
  } catch {
    return false;
  }
}

export function markDailyClaimedToday(studentId: string) {
  try {
    localStorage.setItem(`noah3_daily_claimed_${studentId}`, getTodayDateKeyHK());
  } catch {}
}

export function shouldAutoOpenDailyCheckIn(studentId: string): boolean {
  try {
    const today = getTodayDateKeyHK();
    if (localStorage.getItem(`noah3_daily_claimed_${studentId}`) === today) return false;
    return localStorage.getItem(`noah3_daily_checkin_${studentId}`) !== today;
  } catch {
    return false;
  }
}

export function markDailyCheckInSeen(studentId: string) {
  try {
    localStorage.setItem(`noah3_daily_checkin_${studentId}`, getTodayDateKeyHK());
  } catch {}
}

/**
 * 每日首次開啟 App 自動彈出：7 日神經同步簽到盤（商業手遊必備習慣引擎）
 */
export const DailyCheckInModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const {
    user,
    progress,
    navigatorId,
    setCoinsExact,
    updateCoinsAndExp,
    grantStreakFreeze,
    markDailyAttendance,
    showToast,
  } = useGameStore();
  const [claiming, setClaiming] = useState(false);
  const [claimedToday, setClaimedToday] = useState(() =>
    user ? hasClaimedDailyToday(user.studentId) : false
  );

  useEffect(() => {
    if (user) {
      setClaimedToday(hasClaimedDailyToday(user.studentId));
    }
  }, [open, user?.studentId]);

  if (!user) return null;

  const todayHk = getTodayDateKeyHK();
  const todayIso = new Date().toISOString().slice(0, 10);
  const attendedToday =
    claimedToday ||
    progress.attendance.dates.includes(todayHk) ||
    progress.attendance.dates.includes(todayIso);
  // 鎖定當日天數：即使同日打完星圖令 streak +1，今日簽到盤依然固定喺當日而唔會偷跳去第二日！
  const currentCycleDay = attendedToday
    ? ((Math.max(1, progress.attendance.streak || 1) - 1) % 7) + 1
    : ((progress.attendance.streak || 0) % 7) + 1;
  const todayItem = SEVEN_DAY_TRACK[currentCycleDay - 1] || SEVEN_DAY_TRACK[0];
  const navObj = NAVIGATORS[navigatorId];

  const handleClaim = async () => {
    if (claiming || claimedToday) return;
    setClaiming(true);
    haptics.stamp();
    audioEngine.playSfx('stamp');

    try {
      const res = await apiClient.claimDailySupply(user.studentId, Boolean(user.isGuest));
      setClaiming(false);

      if (res.alreadyClaimed) {
        setClaimedToday(true);
        markDailyClaimedToday(user.studentId);
        markDailyCheckInSeen(user.studentId);
        showToast('今日簽到補給已領取，繼續推進今日任務！');
        setTimeout(() => onClose(), 850);
      } else if (res.success) {
        setClaimedToday(true);
        markDailyClaimedToday(user.studentId);
        markDailyCheckInSeen(user.studentId);
        audioEngine.playSfx('clear');
        markDailyAttendance();
        if (res.coins !== undefined) setCoinsExact(res.coins);
        else updateCoinsAndExp(res.reward || todayItem.reward, 0);
        if (todayItem.bonusFreeze) grantStreakFreeze(1);
        showToast(`第 ${currentCycleDay} 日簽到完成：+${res.reward || todayItem.reward} CR！`);
        setTimeout(() => onClose(), 950);
      } else {
        audioEngine.playSfx('wrong');
        showToast('簽到連線失敗，請稍後再試！', true);
      }
    } catch {
      setClaiming(false);
      audioEngine.playSfx('wrong');
      showToast('網絡連線異常，簽到未扣除，請再試一次！', true);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="clip-chamfer relative w-full max-w-md brushed-steel border-t-4 border-amber-400 p-5 space-y-4 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => {
                markDailyCheckInSeen(user.studentId);
                onClose();
              }}
              className="absolute top-3 right-3 text-slate-400 hover:text-white p-1"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* 領航員歡迎抬頭 */}
            <div className="flex items-center gap-3.5 border-b border-white/10 pb-3">
              <img
                src={navObj.img}
                alt={navObj.nameZh}
                className="w-14 h-16 object-cover object-top border border-amber-400/60 bg-slate-950 shrink-0"
              />
              <div>
                <div className="font-tech text-[9px] tracking-[0.26em] text-amber-400 font-bold">
                  DAILY NEURAL CHECK-IN // DAY {currentCycleDay}
                </div>
                <h2 className="font-display text-lg font-black text-white mt-0.5">每日艦長簽到補給</h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {claimedToday
                    ? `今日（第 ${currentCycleDay} 日）登艦津貼已領取，聽日返嚟再解鎖下一日！`
                    : `歡迎歸隊，${user.name}！今日可領取第 ${currentCycleDay} 日登艦津貼。`}
                </p>
              </div>
            </div>

            {/* 7 日簽到矩陣 */}
            <div className="grid grid-cols-4 gap-2">
              {SEVEN_DAY_TRACK.map((item) => {
                const isPast = item.day < currentCycleDay;
                const isToday = item.day === currentCycleDay;
                return (
                  <div
                    key={item.day}
                    className={`relative border p-2.5 text-center transition ${
                      item.isJackpot ? 'col-span-2' : ''
                    } ${
                      isToday
                        ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
                        : isPast
                        ? 'border-emerald-500/40 bg-emerald-950/30 opacity-65'
                        : 'border-white/10 bg-black/45 opacity-80'
                    }`}
                  >
                    <div className="font-tech text-[9px] text-slate-400">DAY 0{item.day}</div>
                    <div className="my-1.5 flex items-center justify-center">
                      {isPast || (isToday && claimedToday) ? (
                        <Check className="w-5 h-5 text-emerald-400" />
                      ) : item.bonusFreeze ? (
                        <Shield className="w-5 h-5 text-sky-300" />
                      ) : item.isJackpot ? (
                        <Sparkles className="w-5 h-5 text-amber-300" />
                      ) : (
                        <Gift className="w-5 h-5 text-cyan-300" />
                      )}
                    </div>
                    <div className={`font-display text-xs font-black ${isToday ? 'text-amber-300' : 'text-white'}`}>
                      {item.label}
                    </div>
                    {isToday && claimedToday && (
                      <div className="animate-stamp-slam absolute inset-0 flex items-center justify-center bg-emerald-950/70 font-display text-[10px] font-black text-emerald-300 tracking-widest border border-emerald-400">
                        CLAIMED
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={claiming || claimedToday}
              onClick={handleClaim}
              className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-3.5 font-display text-xs font-black tracking-[0.22em] text-slate-950 transition disabled:opacity-60"
            >
              {claimedToday
                ? 'CHECK-IN COMPLETE'
                : claiming
                ? 'SYNCHRONIZING...'
                : `CLAIM +${todayItem.reward} CR`}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
