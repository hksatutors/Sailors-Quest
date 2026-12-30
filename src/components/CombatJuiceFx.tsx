import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Zap } from 'lucide-react';

export interface HitBurstEvent {
  id: number;
  headline: string; // e.g. "CRITICAL STRIKE!" / "BREACH SHATTERED!" / "PERFECT MIX!"
  damageText?: string; // e.g. "-480 DMG"
  expGain: number;
  coinGain: number;
  combo: number;
  tone: 'cyan' | 'amber' | 'rose' | 'emerald';
}

const TONE_MAP = {
  cyan: {
    flash: 'bg-cyan-300/20',
    ring: 'border-cyan-300 shadow-[0_0_50px_rgba(34,211,238,0.85)]',
    text: 'text-cyan-200',
    spark: '#22d3ee',
  },
  amber: {
    flash: 'bg-amber-300/20',
    ring: 'border-amber-300 shadow-[0_0_50px_rgba(251,191,36,0.85)]',
    text: 'text-amber-200',
    spark: '#fbbf24',
  },
  rose: {
    flash: 'bg-rose-400/25',
    ring: 'border-rose-400 shadow-[0_0_50px_rgba(251,113,133,0.9)]',
    text: 'text-rose-200',
    spark: '#fb7185',
  },
  emerald: {
    flash: 'bg-emerald-300/20',
    ring: 'border-emerald-300 shadow-[0_0_50px_rgba(52,211,153,0.85)]',
    text: 'text-emerald-200',
    spark: '#34d399',
  },
};

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * 💥 3.0 轟擊爽感回饋層 (CombatJuiceOverlay)
 * - 答啱瞬間觸發全屏微閃光＋放射狀衝擊環＋8 向電光火花＋巨型浮動傷害 / EXP / CR 數字＋FEVER 連擊橫幅
 */
export const CombatJuiceOverlay: React.FC<{ burst: HitBurstEvent | null }> = ({ burst }) => {
  const style = burst ? TONE_MAP[burst.tone] : TONE_MAP.cyan;

  return (
    <AnimatePresence>
      {burst && (
        <div key={burst.id} className="pointer-events-none fixed inset-0 z-[75] overflow-hidden">
          {/* 瞬時高能衝擊閃屏 */}
          <motion.div
            initial={{ opacity: 0.75 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className={`absolute inset-0 ${style.flash}`}
          />

          {/* 中央爆擊衝擊環 ＋ 8 向火花 */}
          <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.25, opacity: 0.95 }}
              animate={{ scale: 2.3, opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              className={`w-28 h-28 rounded-full border-4 ${style.ring}`}
            />

            {SPARK_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 110;
              const ty = Math.sin(rad) * 110;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
                  animate={{ x: tx, y: ty, scale: 0.2, opacity: 0 }}
                  transition={{ duration: 0.44, ease: 'easeOut' }}
                  style={{ backgroundColor: style.spark }}
                  className="absolute w-2.5 h-2.5 rotate-45 shadow-[0_0_12px_currentColor]"
                />
              );
            })}

            {/* 巨型浮動暴擊字樣 ＋ 傷害 ＋ EXP/CR 飄字 */}
            <motion.div
              initial={{ scale: 1.55, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: -34, opacity: 1 }}
              exit={{ y: -64, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="absolute flex flex-col items-center whitespace-nowrap"
            >
              <div
                className={`-rotate-3 font-display text-2xl sm:text-3xl font-black tracking-[0.14em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] ${style.text}`}
              >
                {burst.headline}
              </div>

              <div className="mt-1 flex items-center gap-2">
                {burst.damageText && (
                  <span className="bg-rose-600/90 border border-amber-300/80 px-2.5 py-0.5 font-display text-sm font-black text-white shadow-lg">
                    {burst.damageText}
                  </span>
                )}
                <span className="bg-cyan-950/95 border border-cyan-400 px-2.5 py-0.5 font-tech text-xs font-black text-cyan-200 shadow-lg flex items-center gap-1">
                  <Zap className="w-3 h-3 text-cyan-300" /> +{burst.expGain} EXP
                </span>
                <span className="bg-amber-950/95 border border-amber-400 px-2.5 py-0.5 font-tech text-xs font-black text-amber-300 shadow-lg">
                  +{burst.coinGain} CR
                </span>
              </div>

              {burst.combo >= 2 && (
                <div className="mt-1.5 inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-0.5 font-display text-[11px] font-black tracking-[0.2em] text-slate-950 shadow-xl">
                  <Flame className="w-3.5 h-3.5 fill-slate-950" />
                  {burst.combo >= 3 ? `FEVER COMBO x${burst.combo}!!` : `COMBO x${burst.combo}!`}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

/**
 * 🎯 敵方威脅核心／干擾條血條（帶白色延遲扣血拖尾，一擊轟低血條超有爽感！）
 */
export const ThreatIntegrityBar: React.FC<{
  label: string;
  subjectTag: string;
  hpPercent: number; // 0..100
  danger?: boolean;
  combo?: number;
}> = ({ label, subjectTag, hpPercent, danger = false, combo = 0 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(hpPercent)));
  return (
    <div className="relative z-20 shrink-0 px-3 pb-1 max-w-2xl lg:max-w-5xl w-full mx-auto">
      <div className="bg-black/65 backdrop-blur-md border border-white/15 px-3 py-1 space-y-1">
        <div className="flex items-center justify-between gap-2 font-tech text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`px-1.5 py-0.5 font-black tracking-wider shrink-0 ${
                danger ? 'bg-rose-600 text-white' : 'bg-cyan-400 text-slate-950'
              }`}
            >
              {subjectTag}
            </span>
            <span className="font-bold text-slate-200 truncate">{label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {combo >= 2 && (
              <span className="text-amber-300 font-black animate-pulse">
                FEVER x{combo}
              </span>
            )}
            <span className={danger ? 'text-rose-300 font-black' : 'text-cyan-300 font-black'}>
              {clamped}%
            </span>
          </div>
        </div>

        {/* 雙層延遲扣血血條 */}
        <div className="relative h-2 w-full bg-slate-900 overflow-hidden border border-white/10">
          <div
            className="absolute inset-y-0 left-0 bg-amber-300/80 transition-all duration-700 ease-out"
            style={{ width: `${clamped}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 transition-all duration-200 ease-out ${
              danger
                ? 'bg-gradient-to-r from-rose-600 via-red-500 to-amber-400'
                : 'bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-300'
            }`}
            style={{ width: `${clamped}%` }}
          />
        </div>
      </div>
    </div>
  );
};
