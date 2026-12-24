// Vila Sossego: guarda as telas para abrir rápido e mostrar algo mesmo sem sinal.
// As partidas (API) e o Intruso nunca passam por aqui. Suba a VERSAO a cada publicação.
const VERSAO = 'vila-v1';
const BASE = ['/', '/index.html', '/manifest.webmanifest', '/privacidade.html', '/comum/base.css', '/comum/fontes/fontes.css',
  '/comum/icones/icon-192.png', '/comum/icones/icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(VERSAO).then((c) => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting())
));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('vila-') && k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // Tudo que é ao vivo vai direto para o servidor: partidas, nuvem, telão e o Intruso inteiro.
  if (u.pathname.startsWith('/intruso') || u.pathname.includes('/api') || u.pathname === '/healthz') return;
  // Internet primeiro (pega a versão nova); sem sinal, usa a cópia guardada.
  e.respondWith(fetch(r).then((res) => {
    if (res.ok) { const c = res.clone(); caches.open(VERSAO).then((x) => x.put(r, c)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
