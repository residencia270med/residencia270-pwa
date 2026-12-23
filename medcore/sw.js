// o site mudou de endereço: apaga o que ficou guardado do antigo
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.delete('pxs-1').then(()=>self.registration.unregister())));
