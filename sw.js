/* network first, so updates show up right away; falls back to the saved copy when offline */
const CACHE='singing-party-1.5.1';
const FILES=['./','index.html','voice.js?v=1','app.js?v=1.5.1','manifest.webmanifest','icon.svg','apple-touch-icon.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).catch(()=>{})); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
/* on a weak signal, open the saved copy after 2.5 s; once the network has fallen behind, the rest of that launch opens from the saved copy at once */
let slowAt=0;
self.addEventListener('fetch',e=>{ const req=e.request, u=new URL(req.url); if(req.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(new Promise(resolve=>{ let done=false;
    const finish=(r,late)=>{ if(!done&&r){ done=true; if(late) slowAt=Date.now(); resolve(r); } };
    const saved=()=>caches.match(req).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):null));
    const timer=setTimeout(()=>saved().then(m=>finish(m,true)),Date.now()-slowAt<15000?0:2500);
    fetch(req).then(r=>{ if(r.ok&&r.status===200){ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(req,cp)); } clearTimeout(timer); finish(r); })
      .catch(()=>saved().then(c=>{ clearTimeout(timer); finish(c||Response.error()); }));
  })); });
