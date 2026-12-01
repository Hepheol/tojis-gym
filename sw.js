// Toji's Gym : marche sans réseau. Version 8aac139e72
const OCR="ocr-6.0.1",V="tg-8aac139e72",CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","fonts/base.css","fonts/v2.css","fonts/Barlow-400-latin.woff2","fonts/Barlow-500-latin.woff2","fonts/Barlow-600-latin.woff2","fonts/BarlowCondensed-600-latin.woff2","fonts/BarlowCondensed-700-latin.woff2","fonts/Inter-400-latin.woff2","fonts/InterTight-500-latin.woff2","fonts/JetBrainsMono-500-latin.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.startsWith("tg-")).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(req,res)=>{if(res&&(res.ok||res.type==="opaque")){const c=res.clone();caches.open(V).then(x=>x.put(req,c))}return res};
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  // la page : d'abord le réseau (pour les mises à jour), la copie gardée si le réseau traîne ou manque
  if(r.mode==="navigate"){e.respondWith(new Promise(ok=>{let done=false;const fb=()=>caches.match("index.html").then(c=>{if(!done&&c){done=true;ok(c)}});
    const t=setTimeout(fb,3500);fetch(r.url,{cache:"no-cache",credentials:"same-origin"}).then(res=>{clearTimeout(t);if(res.ok)put("index.html",res.clone());if(!done){done=true;ok(res)}}).catch(()=>{clearTimeout(t);fb().then(()=>{if(!done){done=true;ok(Response.error())}})})}));return}
  // module de lecture d'image : gardé à part, il ne change pas avec les versions de l'appli
  if(u.origin===location.origin&&u.pathname.includes("/ocr/")){e.respondWith(caches.open(OCR).then(c=>c.match(r).then(h=>h||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
  // polices et fichiers de l'appli : la copie gardée d'abord
  if(u.origin===location.origin)e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>put(r,res))));
});
