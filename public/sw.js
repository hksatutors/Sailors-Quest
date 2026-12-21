/* ============================================================================
 * 🔔 N.O.A.H. 3.0 PWA Service Worker (sw.js)
 * - 專責接收 Cloudflare Web Push（萊拉 20:00 / 凱爾 21:30 雙副官每晚提醒）
 * - 點擊鎖屏通知直接開啟或聚焦 Sailors' Quest 3.0 頁面
 * - 不攔截快取主程式，確保每次 GitHub Pages 更新即時生效
 * ========================================================================== */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {
    title: '⚓ N.O.A.H. 艦橋通知',
    body: '艦長，今日嘅 3 分鐘神經同步仲未完成呀！快啲歸隊保住連勝！',
    icon: './icons/noah-icon.svg',
    url: './',
    tag: 'noah-daily',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      data.body = event.data.text() || data.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || './icons/noah-icon.svg',
      badge: './icons/noah-icon.svg',
      tag: data.tag || 'noah-daily',
      renotify: true,
      vibrate: [120, 60, 120],
      data: { url: data.url || './' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
