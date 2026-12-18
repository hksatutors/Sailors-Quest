import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * 1. 大廳與實景專用：極淡漂浮全息光塵粒子（令靜態畫面即刻擁有商業手遊「活著」的質感）
 */
export const AmbientLightMotes: React.FC<{ tone?: 'cyan' | 'amber' | 'crimson' }> = ({ tone = 'cyan' }) => {
  const color =
    tone === 'amber'
      ? 'bg-amber-300/45 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
      : tone === 'crimson'
      ? 'bg-rose-400/45 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
      : 'bg-cyan-300/45 shadow-[0_0_8px_rgba(34,211,238,0.6)]';

  const motes = [
    { left: '12%', top: '76%', size: 3, dur: 6.2, delay: 0 },
    { left: '28%', top: '62%', size: 2, dur: 7.4, delay: 1.2 },
    { left: '46%', top: '82%', size: 4, dur: 5.8, delay: 0.6 },
    { left: '64%', top: '70%', size: 2.5, dur: 6.8, delay: 2.1 },
    { left: '79%', top: '84%', size: 3.5, dur: 5.4, delay: 1.5 },
    { left: '91%', top: '64%', size: 2, dur: 7.0, delay: 0.9 },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {motes.map((m, i) => (
        <motion.span
          key={i}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: -90, opacity: [0, 0.75, 0] }}
          transition={{ repeat: Infinity, duration: m.dur, delay: m.delay, ease: 'easeInOut' }}
          style={{ left: m.left, top: m.top, width: m.size, height: m.size }}
          className={`absolute rounded-full ${color}`}
        />
      ))}
    </div>
  );
};

/**
 * 2. 《明日方舟》式 0.85 秒入場任務報幕條 (Mission Entry Cut-in Banner)
 */
export const MissionCutInBanner: React.FC<{
  code: string;
  title: string;
  danger?: boolean;
}> = ({ code, title, danger = false }) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 950);
    return () => clearTimeout(t);
  }, [code, title]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center bg-black/45 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ scaleX: 0.2, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            exit={{ scaleX: 1.1, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`w-full border-y-2 py-4 text-center ${
              danger
                ? 'border-rose-500 bg-[#1a070d]/92'
                : 'border-cyan-400 bg-[#050f1e]/92'
            }`}
          >
            <div
              className={`font-tech text-[10px] tracking-[0.42em] font-black ${
                danger ? 'text-rose-400' : 'text-amber-400'
              }`}
            >
              {code}
            </div>
            <div className="font-display text-xl sm:text-2xl font-black text-white tracking-[0.18em] mt-1">
              {title}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
