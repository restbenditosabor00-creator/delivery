// Service Worker do aplicativo gaifu (PWA + Web Push Nativo)
const CACHE_NAME = 'gaifu-v1';
const ASSETS_ESSENCIAIS = [
  '/',
  '/index.html',
  '/gestor.html',
  '/admin.html',
  '/config.js',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_ESSENCIAIS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Estrategia Network-First para sempre carregar a versao mais recente
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

// Recebimento de notificacao Web Push enviada pelo Supabase
self.addEventListener('push', (event) => {
  let dados = { title: 'gaifu', body: 'Você tem uma nova atualização!', url: '/' };
  try {
    if (event.data) dados = Object.assign(dados, event.data.json());
  } catch (e) {
    if (event.data) dados.body = event.data.text();
  }

  const opcoes = {
    body: dados.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    data: { url: dados.url || '/' }
  };

  event.waitUntil(self.registration.showNotification(dados.title || 'gaifu', opcoes));
});

// Ao tocar na notificacao, abre ou foca o aplicativo
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (janela.url.includes(self.location.origin) && 'focus' in janela) {
          janela.navigate(destino);
          return janela.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(destino);
    })
  );
});
