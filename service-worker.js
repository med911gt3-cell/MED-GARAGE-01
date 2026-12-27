// MED GARAGE v5 — Service Worker
// Network-First | لا يخزن صفحات الإدارة (آمن)

const C = 'med-garage-v5';

// ✅ الملفات العامة فقط (بدون dashboard/invoices/finance/settings/stock)
const PUB = [
  './',
  './index.html',
  './gallery-reviews.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable.png'
];

const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(C).then(c =>
      Promise.allSettled(PUB.map(u => c.add(u).catch(() => {})))
    )
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  let u;
  try { u = new URL(e.request.url); } catch { return; }

  const same = u.origin === location.origin;
  const cdn = CDN.includes(u.hostname);
  if (!same && !cdn) return;

  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r && r.ok && (r.type === 'basic' || r.type === 'cors')) {
          const clone = r.clone();
          caches.open(C).then(c => c.put(e.request, clone));
        }
        return r;
      })
      .catch(() =>
        caches.match(e.request).then(x =>
          x || (e.request.destination === 'document'
            ? caches.match('./index.html')
            : new Response('Offline', { status: 503 }))
        )
      )
  );
});

console.log('✅ MED GARAGE SW v5 loaded');