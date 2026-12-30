import { useEffect, useState } from 'react';

export interface ViewportLayout {
  width: number;
  height: number;
  /** 平板橫屏或桌面寬屏（自動切換左右雙欄戰術座艙，無須捲動即可一覽所有選項！） */
  isLandscapeWide: boolean;
  /** 手機短屏或平板橫屏（高度 <= 740px，自動壓縮上方立繪高度確保下方選項 100% 完整顯示） */
  isCompactHeight: boolean;
  /** 極短螢幕（高度 <= 640px，例如 iPhone SE / 分屏平板） */
  isVeryShort: boolean;
}

function readViewport(): ViewportLayout {
  if (typeof window === 'undefined') {
    return {
      width: 390,
      height: 844,
      isLandscapeWide: false,
      isCompactHeight: false,
      isVeryShort: false,
    };
  }
  const width = Math.round(window.visualViewport?.width || window.innerWidth || 390);
  const height = Math.round(window.visualViewport?.height || window.innerHeight || 844);
  return {
    width,
    height,
    isLandscapeWide: width >= 820 && width > height,
    isCompactHeight: height <= 740,
    isVeryShort: height <= 640,
  };
}

/**
 * 📱 裝置自適應佈局偵測 Hook（支援手機 Safari/Chrome 網址列伸縮、iPad 橫直屏、分屏平板）
 */
export function useViewportLayout(): ViewportLayout {
  const [layout, setLayout] = useState<ViewportLayout>(readViewport);

  useEffect(() => {
    const update = () => {
      const next = readViewport();
      setLayout((prev) =>
        prev.width === next.width && prev.height === next.height ? prev : next
      );
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return layout;
}
