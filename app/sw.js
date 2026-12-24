const cacheName='gestion-v13'
self.onactivate=e=>e.waitUntil(caches.delete('gestion-v12'))
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','./index.html','./style.css','./core.js','./demo.js','./suppliers.js','./filters.js','./directory.js','./orders.js','./storage.js','./sales.js','./inventory.js','./navigation.js','./messages.js','./dashboard.js','./report.js','./main.js','./excel.js','./gestia.svg','./app.webmanifest'])))
self.onfetch=e=>{
 if(!new URL(e.request.url).pathname.startsWith('/api/')&&e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
}
