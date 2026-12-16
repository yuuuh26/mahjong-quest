const cacheName='mahjong-quest-__HASH__', files=__FILES__
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(p=>new Request(p,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('mahjong-quest-')&&k!==cacheName)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
  const path=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html'
  if(files.includes('./'+path))e.respondWith(caches.open(cacheName).then(async c=>await c.match('./'+path)||fetch(e.request)))
})
