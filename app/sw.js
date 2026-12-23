const cacheName='gestion-v10'
self.onactivate=e=>e.waitUntil(caches.delete('gestion-v9'))
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','./index.html','./style.css','./main.js','./excel.js','./icon-192.png','./icon-512.png','./app.webmanifest'])))
self.onfetch=e=>{
 if(!new URL(e.request.url).pathname.startsWith('/api/')&&e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
}
