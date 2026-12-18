import React, { useEffect, useRef, useState } from 'react';

/**
 * 商業手遊質感：平滑滾動跳字數值組件（信用點／EXP 增減時順滑跳動＋閃亮反饋）
 */
export const RollingNumber: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}> = ({ value, prefix = '', suffix = '', durationMs = 520, className = '' }) => {
  const [display, setDisplay] = useState(value);
  const [pulse, setPulse] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const diff = value - startVal;
    if (diff === 0) return;

    if (diff > 0) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 550);
      let rafId = 0;
      const startTime = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(startVal + diff * eased));
        if (p < 1) rafId = requestAnimationFrame(tick);
        else prevRef.current = value;
      };
      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(t);
      };
    } else {
      let rafId = 0;
      const startTime = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(startVal + diff * eased));
        if (p < 1) rafId = requestAnimationFrame(tick);
        else prevRef.current = value;
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }
  }, [value, durationMs]);

  return (
    <span
      className={`inline-block transition-transform duration-300 ${
        pulse ? 'scale-115 text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]' : ''
      } ${className}`}
    >
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
};
