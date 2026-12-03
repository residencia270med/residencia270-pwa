// MEDCORE service worker: guarda apenas o "casco" estático (JS/CSS/ícones).
// Nunca armazena respostas da API nem páginas com dados clínicos.
const CACHE = "medcore-shell-v1";
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest";
  if (!isStatic) {
    if (e.request.mode === "navigate") {
      e.respondWith(fetch(e.request).catch(() => new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MEDCORE — sem conexão</title><body style="font-family:system-ui;padding:32px;color:#0f2a44"><h1>Sem conexão</h1><p>O MEDCORE precisa de conexão com o servidor para acessar o prontuário. Nenhum dado clínico é guardado neste dispositivo.</p><button onclick="location.reload()">Tentar novamente</button></body>',
        { headers: { "Content-Type": "text/html; charset=utf-8" } })));
    }
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) c.put(e.request, res.clone());
    return res;
  }));
});
