/* guarda as páginas para o app abrir mais rápido e funcionar sem internet */
const CACHE = 'vitrine-v2';
const ARQS = ['index.html','entrar.html','painel.html','imovel.html','corretor.html','favoritos.html','estilo.css?v=1','app.js?v=2','icone.svg','manifest.json'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQS)).catch(()=>{})); self.skipWaiting() });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim() });
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET' || new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ const c = r.clone(); caches.open(CACHE).then(x=>x.put(e.request,c)); return r }).catch(()=>caches.match(e.request)));
});
