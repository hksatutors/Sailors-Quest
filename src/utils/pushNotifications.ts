import { apiClient } from '../api/client';

export type PushEnvironmentState =
  | 'supported'
  | 'ios_needs_install'
  | 'denied'
  | 'unsupported';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64Url(buf: ArrayBuffer | null): string {
  if (!buf) return '';
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return window.btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function detectPushEnvironment(): PushEnvironmentState {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIosDevice() && !isStandalonePwa()) return 'ios_needs_install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  return 'supported';
}

export async function registerNoahServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('./sw.js', { scope: './' });
  } catch {
    return null;
  }
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration('./');
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeStudentToPush(studentId: string, isGuest: boolean): Promise<{
  ok: boolean;
  message: string;
}> {
  const envState = detectPushEnvironment();
  if (envState === 'ios_needs_install') {
    return {
      ok: false,
      message: 'iPhone 用戶請先按 Safari 底部「分享 ➔ 加到主畫面」，從主畫面圖示打開後即可開啟每晚鎖屏提醒！',
    };
  }
  if (envState === 'denied') {
    return {
      ok: false,
      message: '此裝置已封鎖通知權限，請到手機／瀏覽器設定中允許本網站發送通知。',
    };
  }
  if (envState === 'unsupported') {
    return { ok: false, message: '此瀏覽器暫不支援 Web Push 通知。' };
  }

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, message: '未授予通知權限，暫未能開啟每晚提醒。' };
  }

  if (isGuest) {
    try {
      const reg = await registerNoahServiceWorker();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification('⚓ N.O.A.H. 萊拉提醒預覽', {
          body: '訪客試玩模式：登入正式學生帳號後，每晚 20:00 同 21:30 就會自動接收鎖屏提醒！',
          icon: './icons/noah-icon.svg',
        });
      }
    } catch {}
    return {
      ok: true,
      message: '🔔 通知權限已開啟！登入正式學生帳號即可啟用每晚 20:00 / 21:30 自動提醒。',
    };
  }

  const cfg = await apiClient.getPushConfig();
  if (!cfg.success || !cfg.enabled || !cfg.vapidPublicKey) {
    return {
      ok: false,
      message: '導師尚未完成後台 Push Worker 與 VAPID 金鑰設定（設定好後學生按一下即生效）！',
    };
  }

  const reg = await registerNoahServiceWorker();
  if (!reg) {
    return { ok: false, message: 'Service Worker 註冊失敗，請使用 HTTPS 正式網址（GitHub Pages）開啟。' };
  }
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const appServerKey = urlBase64ToUint8Array(cfg.vapidPublicKey);
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey.buffer as ArrayBuffer,
    });
  }

  const p256dh = arrayBufferToBase64Url(sub.getKey('p256dh'));
  const auth = arrayBufferToBase64Url(sub.getKey('auth'));
  const saveRes = await apiClient.savePushSubscription({
    studentId,
    endpoint: sub.endpoint,
    p256dh,
    auth,
    deviceInfo: `${isIosDevice() ? 'iOS PWA' : 'Web'} · ${navigator.userAgent.slice(0, 60)}`,
  });

  if (!saveRes.success) {
    return { ok: false, message: saveRes.message || '伺服器儲存推送訂閱失敗' };
  }
  return {
    ok: true,
    message: saveRes.message || '🔔 已開啟每晚雙副官自動提醒（20:00 萊拉／21:30 凱爾）！',
  };
}

export async function unsubscribeStudentFromPush(studentId: string, isGuest: boolean): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const sub = await getCurrentPushSubscription();
    const ep = sub?.endpoint || '';
    if (sub) await sub.unsubscribe();
    if (!isGuest) await apiClient.removePushSubscription(studentId, ep);
    return { ok: true, message: '已關閉此裝置的每晚提醒通知' };
  } catch {
    return { ok: false, message: '關閉通知時發生錯誤' };
  }
}
