import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Coffee,
  Compass,
  Flame,
  Gift,
  Radio,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { NAVIGATORS } from '../config/assets';
import { useGameStore } from '../stores/useGameStore';

export const PATCH_VERSION = 'v3.0.2';

export function shouldShowUpdateNotice(studentId: string): boolean {
  try {
    return localStorage.getItem(`noah_seen_patch_${PATCH_VERSION}_${studentId}`) !== 'true';
  } catch {
    return false;
  }
}

export function markUpdateNoticeSeen(studentId: string) {
  try {
    localStorage.setItem(`noah_seen_patch_${PATCH_VERSION}_${studentId}`, 'true');
  } catch {}
}

/**
 * 📣 N.O.A.H. 3.0 重大改版系統更新公告（首次進入大廳自動彈出一次，設定頁亦可隨時重閱）
 */
export const UpdateNoticeModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { user, navigatorId } = useGameStore();
  const navObj = NAVIGATORS[navigatorId];

  const handleClose = () => {
    audioEngine.playSfx('click');
    if (user) markUpdateNoticeSeen(user.studentId);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="clip-chamfer relative w-full max-w-md max-h-[86dvh] flex flex-col brushed-steel border-t-4 border-cyan-400 overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-3 right-3 z-20 text-slate-400 hover:text-white p-1"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* 頂部海報抬頭 */}
            <div className="shrink-0 bg-gradient-to-r from-[#071b30] via-[#0c1a2e] to-[#1a1308] border-b border-white/10 p-4 flex items-center gap-3.5">
              <img
                src={navObj.img}
                alt={navObj.nameZh}
                className="w-14 h-16 object-cover object-top border border-cyan-400/70 bg-slate-950 shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-1 font-tech text-[9px] tracking-[0.22em] text-amber-300 font-black">
                  <Sparkles className="w-3 h-3" /> MAJOR SYSTEM UPDATE // {PATCH_VERSION}
                </div>
                <h2 className="font-display text-lg font-black text-white mt-0.5">
                  《Sailors&apos; Quest 3.0》全面進化！
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  各位艦長，N.O.A.H. 方舟終端已徹底升級！以下係全新重點改動：
                </p>
              </div>
            </div>

            {/* 可滾動更新內容 */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5 text-xs">
              {[
                {
                  Icon: Radio,
                  tone: 'border-cyan-400 text-cyan-300',
                  title: '生字新玩法：無線電求生（Radio Ops）',
                  desc: '拖曳或點擊生字晶片回應前線求救急電，新增爆擊扣血爽感與「三線急電生字領主」！',
                },
                {
                  Icon: ShieldAlert,
                  tone: 'border-sky-400 text-sky-300',
                  title: '文法新玩法：歸艦閘口捉假幹員',
                  desc: '核對實體紙本報告，紅筆劃出文法破綻拉閘拘捕假幹員，仲有「偽裝對質文法領主」！',
                },
                {
                  Icon: Coffee,
                  tone: 'border-amber-400 text-amber-300',
                  title: '聆聽新玩法：深夜神經調配室',
                  desc: '聽客人點單對話、識破改口陷阱，親手調配星港特飲並挑戰「午夜 VIP 聆聽領主」！',
                },
                {
                  Icon: Compass,
                  tone: 'border-purple-400 text-purple-300',
                  title: 'Roguelite 探索星圖 ＋ 每週偵探重案組',
                  desc: '10 種風險回報隨機事件、遺物疊倍與「見好即收撤離」；每週一解鎖三幕式 OBJECTION! 偵探懸案！',
                },
                {
                  Icon: Flame,
                  tone: 'border-rose-400 text-rose-300',
                  title: '經驗值大幅提升 ＋ 狂飆刷分 1.6x ＋ 連戰加倍',
                  desc: '3.0 每場 EXP 大幅上調，前 6 場全額 100% 經驗！大廳仲可開「狂飆 1.6x EXP」同結算即刻連戰！',
                },
                {
                  Icon: Bell,
                  tone: 'border-cyan-300 text-cyan-200',
                  title: '全新：每晚雙副官鎖屏提醒（防斷簽神器！）',
                  desc: '於大廳點「🔔 每晚提醒」即可啟用 20:00 萊拉溫馨提醒 ＋ 21:30 凱爾斷簽救急警報（當日完成任務自動唔打擾；iPhone 請先喺 Safari 按「分享 ➔ 加到主畫面」再開）！',
                },
                {
                  Icon: Gift,
                  tone: 'border-emerald-400 text-emerald-300',
                  title: '極速 3 步分齡實戰導覽 ＋ 升級補給 +150 CR',
                  desc: '按 SP / JS / HS 分齡設計 30 秒實戰導覽，完成即送 +150 CR 並以艦橋聚光燈帶你體驗 3D 翻牌第一抽！',
                },
              ].map((item) => (
                <div key={item.title} className={`bg-black/50 border-l-2 p-2.5 flex items-start gap-2.5 ${item.tone}`}>
                  <item.Icon className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-black text-white">{item.title}</div>
                    <div className="text-[11px] text-slate-300 leading-snug mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="shrink-0 p-4 pt-2 border-t border-white/10 bg-black/50">
              <button
                type="button"
                onClick={handleClose}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 py-3 font-display text-xs font-black tracking-[0.2em] text-slate-950"
              >
                收到！開始探索 N.O.A.H. 3.0 ➔
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
