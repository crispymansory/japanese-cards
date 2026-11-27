const C='zauch-v6';
const A=['./','index.html','style.css','srs.js','merge.js','quiz.js','app.js','sync.js','data.json','manifest.json','fonts/onest-cyrillic.woff2','fonts/onest-latin.woff2','icons/mark.svg','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@200;300;400;500&display=swap'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A.filter(u=>!u.startsWith('http'))).then(()=>c.add(A[A.length-1]).catch(()=>{}))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
// network-first: обновления подтягиваются сразу, офлайн — из кэша (включая шрифты). API не кэшируется.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||(u.origin===location.origin&&u.pathname.startsWith('/api/')))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
