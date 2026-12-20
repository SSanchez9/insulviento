// Guarda la app para que funcione sin conexión.
// Si cambias algo, sube el número de versión para que se actualice en su móvil.
const CACHE = 'adviento-v38';
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero internet (para recibir cambios); si no hay conexión, la copia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.cache === 'no-store') return;
  if (new URL(e.request.url).pathname.endsWith('.ics')) return; // el calendario lo abre el sistema, sin pasar por aquí
  e.respondWith(
    // la página siempre se pide fresca (sin la copia de 10 min del navegador)
    (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request))
      .then(res => {
        const copia = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

// Aviso diario (lo manda la tarea de GitHub con web push)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Insulviento 🎄', {
    body: d.body || 'Ya puedes abrir tu insulto de hoy. No llores.',
    icon: 'icons/icon-192.png',
    tag: d.tag || 'insulviento-diario',
    data: { url: d.url || './' }
  }));
});

// Al tocar la notificación, abrir la app (o traerla delante si ya estaba abierta)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
    for (const v of ventanas) if ('focus' in v) return v.focus();
    return clients.openWindow(e.notification.data.url);
  }));
});
