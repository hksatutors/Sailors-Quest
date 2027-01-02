import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Gift, KeyRound, RefreshCw, ShieldCheck, Terminal, User, Volume2 } from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { PATCH_VERSION } from '../../components/UpdateNoticeModal';
import { MEDIA_ASSETS, NAVIGATORS, R2_BASE } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { MoodOption } from '../../types/game';

const DAILY_IDIOMS = [
  { id: 'IDIOM_01', en: 'Bite the bullet', zh: '硬著頭皮上；勇敢面對困難', ex: 'I had to bite the bullet and finish the grammar blueprint.' },
  { id: 'IDIOM_02', en: 'Hit the nail on the head', zh: '一針見血；完全講中重點', ex: 'Your analysis of the root word hit the nail on the head!' },
  { id: 'IDIOM_03', en: 'A blessing in disguise', zh: '塞翁失馬；因禍得福', ex: 'Defeating a Nemesis wrong answer is a blessing in disguise.' },
  { id: 'IDIOM_04', en: 'Go the extra mile', zh: '加倍努力；多走一步', ex: 'Captains who go the extra mile unlock rare operator skins.' },
  { id: 'IDIOM_05', en: 'Keep your chin up', zh: '別灰心；保持樂觀', ex: 'Keep your chin up! Three minutes a day builds real mastery.' },
];

export const LoginScreen: React.FC = () => {
  const { loginWithCredentials, enterGuestDemo, setView, pendingClaimCode } = useGameStore();
  const [studentId, setStudentId] = useState('');
  const [pin, setPin] = useState('');
  const [mood, setMood] = useState<MoodOption>('正正常常');
  const [demoLevel, setDemoLevel] = useState<'SP' | 'JS' | 'HS'>('JS');
  const [loading, setLoading] = useState(false);
  const [idiomIdx, setIdiomIdx] = useState(() => Math.floor(Math.random() * DAILY_IDIOMS.length));

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('noah2_saved_cred') || 'null');
      if (saved?.id) setStudentId(saved.id);
      if (saved?.pin) setPin(saved.pin);
    } catch {}
  }, []);

  const idiom = DAILY_IDIOMS[idiomIdx % DAILY_IDIOMS.length];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim() || !pin.trim()) return;
    setLoading(true);
    await loginWithCredentials(studentId.trim(), pin.trim(), mood);
    setLoading(false);
  };

  const handleGuest = async () => {
    setLoading(true);
    await enterGuestDemo(mood, demoLevel);
    setLoading(false);
  };

  return (
    <div className="relative h-full w-full overflow-y-auto flex flex-col items-center justify-center bg-[#040810] px-5 py-6 safe-top safe-bottom">
      {/* 全屏電影級影片背景 + 立繪剪影氛圍 */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 h-full w-full object-cover opacity-55 pointer-events-none scale-105"
        src={MEDIA_ASSETS.videos.login}
      />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-t from-[#03070f] via-[#040a16]/55 to-[#03070f]/75 pointer-events-none" />

      {/* 巨型背景字體浮水印（Endfield 潮流工業感） */}
      <div className="pointer-events-none fixed inset-x-0 top-10 flex justify-center overflow-hidden opacity-[0.07]">
        <span className="font-display text-[130px] sm:text-[210px] font-black tracking-[0.18em] text-cyan-300 leading-none select-none">
          NOAH
        </span>
      </div>

      {/* 側面領航員剪影光影 */}
      <img
        src={NAVIGATORS.lyra.img}
        alt="Lyra"
        className="pointer-events-none fixed -right-12 bottom-0 h-[62vh] object-contain opacity-30 sm:opacity-45 mix-blend-lighten animate-breathe"
      />

      {/* 垂直居中緊湊主視覺＋登錄終端 */}
      <div className="relative z-10 w-full max-w-md space-y-5">
        <header>
          <div className="flex items-center justify-between text-[10px] font-tech tracking-[0.2em] text-cyan-300/80 mb-2.5">
            <span>SYS.2040 // BABEL RECOVERY OS</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> UPLINK READY
            </span>
          </div>

          <div className="border-l-4 border-cyan-400 pl-4">
            <div className="font-tech text-[11px] tracking-[0.3em] text-amber-300 font-bold uppercase">
              Neural Operations &amp; Analysis Hub
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-black tracking-wider text-white leading-none mt-1">
              SAILORS&apos; <span className="text-cyan-400">QUEST</span>
            </h1>
            <div className="mt-2 h-1.5 w-36 hazard-stripe opacity-80" />
          </div>
        </header>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
        {pendingClaimCode && (
          <div className="clip-chamfer-sm border border-amber-400/80 bg-gradient-to-r from-amber-500/25 via-cyan-500/15 to-amber-500/20 backdrop-blur-md px-4 py-3 flex items-center gap-3 shadow-[0_0_24px_rgba(245,158,11,0.3)]">
            <div className="w-9 h-9 shrink-0 border border-amber-300/80 bg-amber-400/20 flex items-center justify-center text-amber-300">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-black">
                CLASS AIRDROP DETECTED // 課堂空投鎖定
              </div>
              <div className="text-xs font-bold text-white leading-snug mt-0.5">
                偵測到空投密令 <span className="font-tech text-amber-300 px-1.5 py-0.5 bg-black/50 border border-amber-400/50">{pendingClaimCode}</span> — 登入後自動入帳信用點！
              </div>
            </div>
          </div>
        )}
        <div className="clip-chamfer bg-[#071222]/85 backdrop-blur-xl border border-cyan-400/35 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2 mb-4">
            <span className="font-tech text-[11px] tracking-[0.2em] text-cyan-300 font-bold">
              // CAPTAIN AUTHENTICATION
            </span>
            <span className="font-tech text-[10px] text-amber-300 font-bold">{PATCH_VERSION}</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <div className="relative border-b border-cyan-400/35 focus-within:border-cyan-300 bg-slate-950/60">
              <User className="w-4 h-4 text-cyan-400 absolute left-3 top-3.5" />
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="幹員編號 CAPTAIN ID"
                className="w-full bg-transparent pl-10 pr-3 py-3 text-sm font-tech tracking-wider text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="relative border-b border-cyan-400/35 focus-within:border-cyan-300 bg-slate-950/60">
              <KeyRound className="w-4 h-4 text-cyan-400 absolute left-3 top-3.5" />
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="神經密鑰 PIN CODE"
                className="w-full bg-transparent pl-10 pr-3 py-3 text-sm font-tech tracking-widest text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 bg-slate-950/60 border-b border-slate-700 px-3 py-2">
              <span className="text-[11px] font-tech text-slate-400 shrink-0">今日狀態</span>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as MoodOption)}
                className="bg-transparent text-xs font-bold text-cyan-200 focus:outline-none text-right flex-1"
              >
                <option value="好有鬥志" className="bg-slate-950">🤩 好有鬥志（+20% EXP 衝勁加成）</option>
                <option value="正正常常" className="bg-slate-950">🙂 正正常常（平衡執勤）</option>
                <option value="攰到抽筋" className="bg-slate-950">😮‍💨 攰到抽筋（+30% 限時）</option>
                <option value="壓力爆煲" className="bg-slate-950">🤯 壓力爆煲（+30% 減壓）</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-300 py-3.5 px-4 text-sm font-display font-black tracking-[0.16em] text-slate-950 flex items-center justify-between hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
            >
              <span>{loading ? 'SYNCHRONIZING...' : 'SYNC START // 同步潛航'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Store 合規：免帳號訪客試玩 ＋ 招生用 SP/JS/HS 學段快速預覽 */}
          <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-tech text-slate-400">
              <span>試玩／示範學段：</span>
              <div className="flex gap-1">
                {(['SP', 'JS', 'HS'] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setDemoLevel(lv)}
                    className={`px-2 py-0.5 border font-bold ${
                      demoLevel === lv
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    {lv === 'SP' ? '高小 SP' : lv === 'JS' ? '初中 JS' : '高中 HS'}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleGuest}
              className="w-full border border-amber-400/45 bg-amber-400/10 py-2.5 px-3 text-xs font-bold text-amber-200 hover:bg-amber-400/20 flex items-center justify-center gap-2 transition"
            >
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              訪客試玩（免帳號體驗 {demoLevel} 模式與 3 分鐘首戰）
            </button>
          </div>
        </div>

        {/* 極簡單條每日實戰英語電報帶 */}
        <div className="flex items-center justify-between gap-3 bg-black/65 backdrop-blur-md border-l-2 border-amber-400 px-3.5 py-2">
          <div className="min-w-0">
            <div className="text-[10px] font-tech text-amber-300 tracking-wider">DAILY IDIOM // {idiom.en}</div>
            <div className="text-xs text-slate-200 truncate">{idiom.zh}</div>
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                audioEngine.playSpeechSmart(`${idiom.en}. ${idiom.ex}`, {
                  directUrl: `${R2_BASE}/Questions/Audio/${idiom.id}.mp3`,
                  cacheKeyOverride: `Questions/Audio/${idiom.id}.mp3`,
                  rate: 0.96,
                  gender: 'Female',
                })
              }
              className="p-1.5 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/20"
              title="試聽 ElevenLabs 發音"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIdiomIdx((i) => i + 1)}
              className="p-1.5 border border-slate-700 text-slate-300 hover:bg-slate-800"
              title="換一句"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 導師中央管理台低調入口 */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setView('admin')}
            className="inline-flex items-center gap-1.5 px-3 py-1 font-tech text-[10px] tracking-[0.18em] text-slate-400 hover:text-amber-300 transition"
          >
            <Terminal className="w-3.5 h-3.5" />
            TEACHER COMMAND CONSOLE // 導師中央管理台
          </button>
        </div>
        </motion.section>
      </div>
    </div>
  );
};
