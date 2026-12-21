import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, BellOff, CheckCircle2, Send, Share, Smartphone, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { audioEngine } from '../audio/audioEngine';
import { NAVIGATORS } from '../config/assets';
import { useGameStore } from '../stores/useGameStore';
import {
  detectPushEnvironment,
  getCurrentPushSubscription,
  subscribeStudentToPush,
  unsubscribeStudentFromPush,
  type PushEnvironmentState,
} from '../utils/pushNotifications';

/**
 * 🔔 Duolingo 式每晚雙副官提醒設定視窗（支援 Android / 電腦 / iOS 16.4+ PWA）
 */
export const PushReminderModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onStatusChange?: (subscribed: boolean) => void;
}> = ({ open, onClose, onStatusChange }) => {
  const { user, showToast } = useGameStore();
  const [envState, setEnvState] = useState<PushEnvironmentState>('supported');
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEnvState(detectPushEnvironment());
    getCurrentPushSubscription().then((sub) => {
      const hasSub = Boolean(sub);
      setSubscribed(hasSub);
      onStatusChange?.(hasSub);
    });
  }, [open]);

  if (!user) return null;

  const handleEnable = async () => {
    setBusy(true);
    audioEngine.playSfx('click');
    const res = await subscribeStudentToPush(user.studentId, Boolean(user.isGuest));
    setBusy(false);
    showToast(res.message, !res.ok);
    if (res.ok) {
      audioEngine.playSfx('clear');
      setSubscribed(true);
      onStatusChange?.(true);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    const res = await unsubscribeStudentFromPush(user.studentId, Boolean(user.isGuest));
    setBusy(false);
    showToast(res.message, !res.ok);
    if (res.ok) {
      setSubscribed(false);
      onStatusChange?.(false);
    }
  };

  const handleSendTest = async () => {
    if (user.isGuest) {
      showToast('訪客模式：登入正式學生帳號後即可由雲端發送真實鎖屏測試推送！');
      return;
    }
    setTesting(true);
    const res = await apiClient.sendTestPush(user.studentId);
    setTesting(false);
    showToast(res.message || (res.success ? '測試推送已發送！' : '發送失敗'), !res.success);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[88] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="clip-chamfer relative w-full max-w-md brushed-steel border-t-4 border-cyan-400 p-5 space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 text-slate-400 hover:text-white p-1"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="flex -space-x-2 shrink-0">
                <img
                  src={NAVIGATORS.lyra.img}
                  alt="Lyra"
                  className="w-11 h-11 object-cover object-top border border-amber-400 bg-slate-950"
                />
                <img
                  src={NAVIGATORS.kael.img}
                  alt="Kael"
                  className="w-11 h-11 object-cover object-top border border-cyan-400 bg-slate-950"
                />
              </div>
              <div>
                <div className="font-tech text-[9px] tracking-[0.22em] text-cyan-300 font-bold">
                  NIGHTLY STREAK GUARD // PWA PUSH
                </div>
                <h2 className="font-display text-base font-black text-white">每晚雙副官自動提醒</h2>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-200 leading-relaxed">
              <div className="bg-black/50 border-l-2 border-amber-400 px-3 py-2">
                <strong className="text-amber-300">20:00 萊拉溫馨提醒：</strong>若你當日仲未做 3 分鐘值班，準時溫提你拎紅印！
              </div>
              <div className="bg-black/50 border-l-2 border-rose-500 px-3 py-2">
                <strong className="text-rose-300">21:30 凱爾斷簽救急：</strong>距離午夜前最後警報！<strong className="text-emerald-300">只要今日已完成 1 關，系統會自動跳過，絕不打擾！</strong>
              </div>
            </div>

            {envState === 'ios_needs_install' ? (
              <div className="bg-amber-400/10 border border-amber-400/50 p-3.5 space-y-2 text-xs">
                <div className="font-black text-amber-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" /> iPhone / iPad 開啟鎖屏提醒 2 步教學
                </div>
                <div className="text-slate-200 space-y-1.5 leading-relaxed">
                  <div className="flex items-start gap-2">
                    <span className="font-tech font-black text-cyan-300">01</span>
                    <span>
                      點 Safari 畫面底部嘅 <strong className="text-white inline-flex items-center gap-0.5"><Share className="w-3 h-3" /> 分享掣</strong> ➔ 向下滑揀 <strong className="text-amber-300">「加到主畫面 (Add to Home Screen)」</strong>。
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-tech font-black text-cyan-300">02</span>
                    <span>
                      從手機桌面打開 <strong className="text-white">N.O.A.H.</strong> 圖示，再按一次「每晚提醒」即可接收鎖屏通知！
                    </span>
                  </div>
                </div>
              </div>
            ) : subscribed ? (
              <div className="space-y-2.5">
                <div className="bg-emerald-950/50 border border-emerald-400/50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  此裝置已啟用每晚雙副官自動推送提醒！
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleSendTest}
                    className="clip-chamfer-sm bg-cyan-400 hover:bg-cyan-300 py-2.5 font-display text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> {testing ? '發送中...' : '測試通知'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDisable}
                    className="border border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 py-2.5 text-xs font-bold text-rose-200 flex items-center justify-center gap-1.5"
                  >
                    <BellOff className="w-3.5 h-3.5" /> 關閉提醒
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleEnable}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 py-3 font-display text-xs font-black tracking-[0.18em] text-slate-950 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Bell className="w-4 h-4" />
                {busy ? 'CONNECTING...' : '開啟每晚 20:00 / 21:30 提醒'}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
