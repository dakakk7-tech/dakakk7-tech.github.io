// IPHONE_1: показывает уведомления, даже когда приложение закрыто. Страницы не кэширует, поэтому версия всегда свежая
const BOX = 'dudka-admin';
const get = async (k) => { const r = await (await caches.open(BOX)).match('/' + k); return r ? r.json() : null; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => e.waitUntil((async () => {
  let n = { title: 'Новое в магазине', body: 'Откройте управление', url: '/admin' };
  try {
    const c = await get('push');
    for (const host of c.hosts) {
      try {
        const r = await fetch(host + '/api/pc/push/inbox', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: c.id, key: c.key }), signal: AbortSignal.timeout(8000) });
        const x = (await r.json()).items[0];
        if (x) { n = x; break; }
      } catch (err) { /* пробуем запасной адрес */ }
    }
  } catch (err) { /* покажем общий текст */ }
  await self.registration.showNotification(n.title, { body: n.body, icon: '/admin-app/icon-192.png', tag: String(n.at || Date.now()), data: { url: n.url } });
  try { const b = await get('badge') || { n: 0 }; await (await caches.open(BOX)).put('/badge', new Response(JSON.stringify({ n: b.n + 1 }))); await self.navigator.setAppBadge(b.n + 1); } catch (err) { /* без значка */ }
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/admin';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    if (l[0]) { l[0].postMessage({ open: url }); return l[0].focus(); }
    return self.clients.openWindow('/admin-app/?to=' + encodeURIComponent(url));
  }));
});
