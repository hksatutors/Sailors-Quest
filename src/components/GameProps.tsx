import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/* ============================================================================
 * 1. 實時艦載聲波示波器 (Live Tactical Oscilloscope) — Direction C
 * ========================================================================== */
export const LiveOscilloscope: React.FC<{
  active?: boolean;
  danger?: boolean;
  label?: string;
}> = ({ active = true, danger = false, label }) => {
  const bars = [26, 52, 34, 78, 45, 92, 60, 38, 84, 48, 70, 32, 88, 56, 40, 74, 30, 64, 42, 24];
  const color = danger ? '#fb7185' : '#22d3ee';
  return (
    <div className="flex items-center gap-2.5 bg-black/65 border border-white/10 px-3 py-1.5 backdrop-blur-md">
      <div className="flex items-end gap-[2.5px] h-5">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            animate={
              active
                ? {
                    height: [`${Math.max(18, h * 0.35)}%`, `${h}%`, `${Math.max(20, h * 0.45)}%`],
                  }
                : { height: '20%' }
            }
            transition={{
              repeat: Infinity,
              duration: 0.65 + (i % 5) * 0.14,
              ease: 'easeInOut',
            }}
            style={{ backgroundColor: color }}
            className="w-[2.5px] rounded-full opacity-90"
          />
        ))}
      </div>
      {label && (
        <span className={`font-tech text-[10px] tracking-[0.18em] font-bold ${danger ? 'text-rose-300' : 'text-cyan-200'}`}>
          {label}
        </span>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. 精緻自繪發光試管／能量酒瓶 (Reagent Bottle Prop — Zero Emoji!) — Direction F
 * ========================================================================== */
export const ReagentBottleSvg: React.FC<{
  colorHex: string;
  selected?: boolean;
  variant?: 'BASE' | 'EFFECT' | 'MODIFIER';
}> = ({ colorHex, selected = false, variant = 'BASE' }) => {
  if (variant === 'EFFECT') {
    // 藥劑膠囊安瓿瓶
    return (
      <svg viewBox="0 0 44 54" className="w-8 h-10 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]">
        <rect x="16" y="3" width="12" height="5" rx="1.5" fill="#94a3b8" />
        <rect x="18" y="8" width="8" height="4" fill="#cbd5e1" />
        <path
          d="M14 14 H30 L34 22 V44 C34 48 31 50 27 50 H17 C13 50 10 48 10 44 V22 Z"
          fill="rgba(15,23,42,0.75)"
          stroke={selected ? '#fbbf24' : 'rgba(255,255,255,0.45)'}
          strokeWidth={selected ? '2.2' : '1.4'}
        />
        <path
          d="M12 27 H32 V43 C32 46.5 29.5 48 26.5 48 H17.5 C14.5 48 12 46.5 12 43 Z"
          fill={colorHex}
          fillOpacity="0.88"
        />
        <rect x="15" y="18" width="2.5" height="24" rx="1.2" fill="white" fillOpacity="0.35" />
      </svg>
    );
  }

  if (variant === 'MODIFIER') {
    // 精密調配滴管／規格模組
    return (
      <svg viewBox="0 0 44 54" className="w-8 h-10 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]">
        <rect x="17" y="4" width="10" height="8" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
        <polygon
          points="22,12 34,24 30,48 14,48 10,24"
          fill="rgba(15,23,42,0.75)"
          stroke={selected ? '#f472b6' : 'rgba(255,255,255,0.45)'}
          strokeWidth={selected ? '2.2' : '1.4'}
        />
        <polygon points="13,29 31,29 28.5,46 15.5,46" fill={colorHex} fillOpacity="0.88" />
        <line x1="17" y1="20" x2="17" y2="41" stroke="white" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 標準長頸吧檯玻璃基酒瓶
  return (
    <svg viewBox="0 0 44 58" className="w-8 h-11 shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)]">
      <rect x="17" y="2" width="10" height="5" rx="1" fill="#d4af37" />
      <rect x="18" y="7" width="8" height="10" fill="rgba(226,232,240,0.22)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <path
        d="M18 17 L10 24 V50 C10 53 12 55 15 55 H29 C32 55 34 53 34 50 V24 L26 17 Z"
        fill="rgba(15,23,42,0.75)"
        stroke={selected ? '#22d3ee' : 'rgba(255,255,255,0.45)'}
        strokeWidth={selected ? '2.2' : '1.4'}
      />
      <path
        d="M12 28 H32 V49 C32 51.5 30.5 53 28 53 H16 C13.5 53 12 51.5 12 49 Z"
        fill={colorHex}
        fillOpacity="0.86"
      />
      <rect x="14" y="34" width="16" height="9" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
      <line x1="15" y1="23" x2="15" y2="48" stroke="white" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

/* ============================================================================
 * 3. 商業級科幻調酒裝置：金屬注液噴嘴 ＋ 漸層發光水晶杯 ＋ LED 霓虹杯墊 — Direction F
 * ========================================================================== */
export const CrystalTumblerSvg: React.FC<{
  baseColor?: string;
  effectColor?: string;
  modColor?: string;
  hasIce?: boolean;
  isHot?: boolean;
  isZeroSugar?: boolean;
  pourColor?: string | null;
  isShaking?: boolean;
}> = ({
  baseColor,
  effectColor,
  modColor,
  hasIce = false,
  isHot = false,
  isZeroSugar = false,
  pourColor = null,
  isShaking = false,
}) => {
  const layers = [baseColor, effectColor, modColor].filter((c): c is string => Boolean(c));
  const fillCount = layers.length;
  const topColor = layers[layers.length - 1] || '#fbbf24';
  const bottomColor = layers[0] || '#06b6d4';
  const midColor = layers[1] || topColor;
  const liquidTopY = fillCount === 0 ? 118 : fillCount === 1 ? 82 : fillCount === 2 ? 56 : 36;
  const uid = React.useId().replace(/:/g, '');

  return (
    <div className="relative w-32 flex flex-col items-center select-none">
      {/* 頂部金屬注液噴嘴 (Synthesizer Nozzle) */}
      <div className="relative z-20 flex flex-col items-center -mb-2">
        <div className="w-14 h-3 bg-gradient-to-b from-slate-500 via-slate-700 to-slate-900 border border-white/20 rounded-t-sm flex items-center justify-center">
          <span
            style={{
              backgroundColor: pourColor || (fillCount === 3 ? '#34d399' : '#fbbf24'),
              boxShadow: `0 0 8px ${pourColor || (fillCount === 3 ? '#34d399' : '#fbbf24')}`,
            }}
            className="w-6 h-1 rounded-full transition-colors"
          />
        </div>
        <div className="w-4 h-2.5 bg-gradient-to-b from-slate-600 to-slate-900 border-x border-b border-white/20" />
      </div>

      {/* 玻璃杯與動態注液流主體 */}
      <motion.div
        animate={isShaking ? { rotate: [-3.5, 3.5, -2.5, 2, 0], y: [-2, 1.5, -1.5, 0] } : { rotate: 0, y: 0 }}
        transition={{ duration: 0.34 }}
        className="relative w-32 h-36 flex items-end justify-center"
      >
        {/* 發光注液光柱＋液面水花 */}
        <AnimatePresence>
          {pourColor && (
            <motion.div
              initial={{ scaleY: 0, opacity: 0.9 }}
              animate={{ scaleY: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              style={{
                height: `${Math.max(28, liquidTopY + 10)}px`,
                background: `linear-gradient(180deg, ${pourColor}, #ffffff)`,
                boxShadow: `0 0 18px ${pourColor}`,
              }}
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[5px] origin-top rounded-full z-20"
            />
          )}
        </AnimatePresence>

        {/* 熱飲緩緩升起的立體白煙 */}
        {isHot && fillCount > 0 && (
          <div className="pointer-events-none absolute top-1 inset-x-6 flex justify-around z-20">
            {[0, 0.65, 1.3].map((delay, i) => (
              <div
                key={i}
                style={{ animationDelay: `${delay}s` }}
                className="animate-steam-float w-4 h-9 rounded-full bg-amber-100/35 blur-[4px]"
              />
            ))}
          </div>
        )}

        {/* 霓虹 LED 杯墊底部光暈 */}
        {fillCount > 0 && (
          <div
            style={{
              background: `radial-gradient(ellipse at center, ${bottomColor}80 0%, ${topColor}30 45%, transparent 75%)`,
            }}
            className="pointer-events-none absolute bottom-0 inset-x-2 h-8 blur-md transition-all duration-500"
          />
        )}

        <svg viewBox="0 0 128 138" className="relative z-10 w-32 h-36 drop-shadow-[0_14px_24px_rgba(0,0,0,0.9)]">
          <defs>
            <clipPath id={`inner_${uid}`}>
              <polygon points="22,20 106,20 94,116 34,116" />
            </clipPath>
            <linearGradient id={`liq_${uid}`} x1="0" y1="1" x2="0.15" y2="0">
              <stop offset="0%" stopColor={bottomColor} stopOpacity="0.95" />
              <stop offset="52%" stopColor={midColor} stopOpacity="0.9" />
              <stop offset="100%" stopColor={topColor} stopOpacity="0.86" />
            </linearGradient>
            <linearGradient id={`glass_${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="white" stopOpacity="0.34" />
              <stop offset="18%" stopColor="white" stopOpacity="0.06" />
              <stop offset="76%" stopColor="white" stopOpacity="0.02" />
              <stop offset="100%" stopColor="white" stopOpacity="0.26" />
            </linearGradient>
            <radialGradient id={`glow_${uid}`} cx="50%" cy="65%" r="55%">
              <stop offset="0%" stopColor="white" stopOpacity="0.35" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 玻璃杯背底與切面線 */}
          <polygon
            points="20,18 108,18 95,122 33,122"
            fill="rgba(8,10,18,0.72)"
            stroke="rgba(226,232,240,0.48)"
            strokeWidth="1.8"
          />

          {/* 漸層混合發光液體 */}
          <g clipPath={`url(#inner_${uid})`}>
            {fillCount > 0 && (
              <>
                <rect
                  x="18"
                  y={liquidTopY}
                  width="92"
                  height={120 - liquidTopY}
                  fill={`url(#liq_${uid})`}
                  style={{ transition: 'all 0.4s cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                {/* 內部折射高光 */}
                <rect
                  x="18"
                  y={liquidTopY}
                  width="92"
                  height={120 - liquidTopY}
                  fill={`url(#glow_${uid})`}
                />
                {/* 液面彎月反光弧線 */}
                <ellipse
                  cx="64"
                  cy={liquidTopY}
                  rx="42"
                  ry="4.5"
                  fill="white"
                  fillOpacity="0.35"
                  style={{ transition: 'all 0.4s cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                {/* 注液濺起波紋 */}
                {pourColor && (
                  <ellipse
                    cx="64"
                    cy={liquidTopY}
                    rx="24"
                    ry="6"
                    fill="none"
                    stroke="white"
                    strokeWidth="2"
                    strokeOpacity="0.85"
                  />
                )}
              </>
            )}

            {/* 立體 3D 切面晶瑩冰塊 (Extra Ice) */}
            {hasIce && fillCount > 0 && (
              <g opacity="0.9">
                <g transform="translate(36, 40) rotate(-14)">
                  <rect width="19" height="17" rx="3" fill="#e0f2fe" fillOpacity="0.85" stroke="#ffffff" strokeWidth="1.2" />
                  <polygon points="2,2 16,2 12,7 2,7" fill="white" fillOpacity="0.65" />
                </g>
                <g transform="translate(68, 43) rotate(16)">
                  <rect width="18" height="16" rx="3" fill="#bae6fd" fillOpacity="0.82" stroke="#ffffff" strokeWidth="1.2" />
                  <polygon points="2,2 15,2 11,6 2,6" fill="white" fillOpacity="0.55" />
                </g>
                <g transform="translate(52, 56) rotate(-5)">
                  <rect width="17" height="15" rx="3" fill="#7dd3fc" fillOpacity="0.68" stroke="#e0f2fe" strokeWidth="1" />
                </g>
              </g>
            )}

            {/* Zero-Sugar 專屬全息紫晶能量環 */}
            {isZeroSugar && fillCount > 0 && (
              <ellipse
                cx="64"
                cy={Math.min(96, liquidTopY + 20)}
                rx="30"
                ry="5"
                fill="none"
                stroke="#e9d5ff"
                strokeWidth="1.6"
                strokeDasharray="6 4"
              />
            )}

            {/* 細膩氣泡上升微粒 */}
            {fillCount > 0 && (
              <g>
                <circle cx="44" cy="100" r="2.2" fill="white" className="animate-bubble-rise" />
                <circle cx="58" cy="106" r="1.7" fill="white" style={{ animationDelay: '0.5s' }} className="animate-bubble-rise" />
                <circle cx="74" cy="98" r="2.8" fill="white" style={{ animationDelay: '1.0s' }} className="animate-bubble-rise" />
                <circle cx="82" cy="108" r="1.5" fill="white" style={{ animationDelay: '1.5s' }} className="animate-bubble-rise" />
              </g>
            )}
          </g>

          {/* 水晶玻璃切面反光與厚底底座 */}
          <polygon points="20,18 108,18 95,122 33,122" fill={`url(#glass_${uid})`} />
          <line x1="30" y1="24" x2="39" y2="110" stroke="white" strokeOpacity="0.42" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="33,113 95,113 93,122 35,122" fill="rgba(255,255,255,0.24)" />
          <ellipse cx="64" cy="18" rx="44" ry="4.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" />

          {/* 發光 LED 吧檯杯墊 */}
          <ellipse cx="64" cy="126" rx="44" ry="7" fill="#0f172a" stroke={fillCount > 0 ? topColor : '#475569'} strokeWidth="2" />
          <ellipse cx="64" cy="126" rx="32" ry="3.5" fill={fillCount > 0 ? topColor : '#334155'} fillOpacity="0.45" />
        </svg>
      </motion.div>

      {/* 3 顆杯墊 LED 原料狀態燈 (B / E / S) */}
      <div className="flex items-center gap-1.5 -mt-1 z-20 bg-black/80 border border-white/15 px-2.5 py-0.5 rounded-full">
        {[
          { label: 'B', color: baseColor },
          { label: 'E', color: effectColor },
          { label: 'S', color: modColor },
        ].map((slot) => (
          <span key={slot.label} className="flex items-center gap-1 font-tech text-[8px] text-slate-300">
            <span
              style={{
                backgroundColor: slot.color || '#334155',
                boxShadow: slot.color ? `0 0 6px ${slot.color}` : 'none',
              }}
              className="w-2 h-2 rounded-full"
            />
            {slot.label}
          </span>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. 工業鋼鐵氣密百葉閘門 (Airlock Blast Shutter) — Direction E
 * ========================================================================== */
export const AirlockShutterOverlay: React.FC<{ closed: boolean; label?: string }> = ({
  closed,
  label = 'CONTAINMENT LOCKED',
}) => (
  <AnimatePresence>
    {closed && (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden flex flex-col justify-between">
        <motion.div
          initial={{ y: '-100%' }}
          animate={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="h-1/2 w-full bg-gradient-to-b from-[#1e293b] via-[#0f172a] to-[#1e293b] border-b-4 border-rose-500 flex flex-col justify-end"
        >
          <div className="h-3 w-full hazard-stripe opacity-80" />
        </motion.div>
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: '0%' }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="h-1/2 w-full bg-gradient-to-t from-[#1e293b] via-[#0f172a] to-[#1e293b] border-t-4 border-rose-500 flex flex-col justify-start items-center"
        >
          <div className="h-3 w-full hazard-stripe opacity-80" />
          <div className="mt-2 bg-rose-600/90 px-3 py-0.5 font-display text-[10px] font-black tracking-[0.25em] text-white">
            {label}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

/* ============================================================================
 * 5. 實體立體海關印章鍵 (Tactical Rubber Stamp Button — Zero Emoji!) — Direction E
 * ========================================================================== */
export const TacticalRubberStamp: React.FC<{
  variant: 'approve' | 'arrest';
  title: string;
  subtitle: string;
  onClick: () => void;
  fullWidth?: boolean;
}> = ({ variant, title, subtitle, onClick, fullWidth = false }) => {
  const isApprove = variant === 'approve';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${fullWidth ? 'col-span-2' : ''} group relative overflow-hidden border-2 py-3 px-3 text-left transition active:translate-y-0.5 ${
        isApprove
          ? 'border-emerald-700 bg-[#08261e] hover:bg-[#0b3328] shadow-[0_5px_0_#064e3b]'
          : 'border-rose-700 bg-[#2c0910] hover:bg-[#3d0d16] shadow-[0_5px_0_#7f1d1d]'
      }`}
    >
      <div
        className={`absolute top-0 inset-x-0 h-1 ${
          isApprove ? 'bg-emerald-400' : 'bg-rose-500'
        }`}
      />
      <div className="flex items-center justify-between">
        <div>
          <div
            className={`font-display text-sm font-black tracking-[0.16em] ${
              isApprove ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {title}
          </div>
          <div className="text-[11px] font-bold text-slate-200/85 mt-0.5">{subtitle}</div>
        </div>
        <div
          className={`w-7 h-7 border-2 rotate-12 flex items-center justify-center font-tech text-[9px] font-black ${
            isApprove ? 'border-emerald-400/70 text-emerald-300' : 'border-rose-400/70 text-rose-300'
          }`}
        >
          {isApprove ? 'OK' : 'NO'}
        </div>
      </div>
    </button>
  );
};
