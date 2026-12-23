// guarda só a tela de entrada, para abrir mesmo com internet ruim; sempre tenta a versão nova primeiro
const N='pxs-1',A=['./','config.js','entrada.js','manifest.webmanifest','icone.svg','icone-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||!u.href.startsWith(self.registration.scope))return;
e.respondWith((async()=>{const c=await caches.open(N),g=await c.match(e.request,{ignoreSearch:true}),r=fetch(e.request,{cache:'no-cache'}).then(x=>{if(x.ok)e.waitUntil(c.put(e.request,x.clone()));return x});if(!g)return r;r.catch(()=>{});return Promise.race([r.catch(()=>g),new Promise(k=>setTimeout(()=>k(g),2500))])})())});
