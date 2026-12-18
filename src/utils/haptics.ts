/**
 * 📳 輕量跨平台觸覺震動回饋（支援 Android Chrome / Capacitor 原生 Haptics）
 */
export const haptics = {
  tap() {
    try {
      navigator.vibrate?.(10);
    } catch {}
  },
  stamp() {
    try {
      navigator.vibrate?.(18);
    } catch {}
  },
  critical() {
    try {
      navigator.vibrate?.([18, 35, 30]);
    } catch {}
  },
  warning() {
    try {
      navigator.vibrate?.([40, 25, 40]);
    } catch {}
  },
  unlock() {
    try {
      navigator.vibrate?.([15, 25, 15, 25, 40]);
    } catch {}
  },
};
