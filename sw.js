// Toji's Gym : marche sans réseau. Version 2efbece03e
const OCR="ocr-6.0.1",V="tg-2efbece03e",CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","fonts/base.css","fonts/v2.css","fonts/Barlow-400-latin.woff2","fonts/Barlow-500-latin.woff2","fonts/Barlow-600-latin.woff2","fonts/BarlowCondensed-600-latin.woff2","fonts/BarlowCondensed-700-latin.woff2","fonts/Inter-400-latin.woff2","fonts/InterTight-500-latin.woff2","fonts/JetBrainsMono-500-latin.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.startsWith("tg-")).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(req,res)=>{if(res&&(res.ok||res.type==="opaque")){const c=res.clone();caches.open(V).then(x=>x.put(req,c))}return res};
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
  // fichier partagé vers l'appli : mis de côté, puis la page l'ouvre dans l'import d'activité
  if(r.method==="POST"&&u.pathname.endsWith("/partage")){e.respondWith(r.formData().then(fd=>{const f=fd.get("f");return f&&f.size?caches.open("share-tg").then(c=>c.put("partage",new Response(f,{headers:{"content-type":f.type||"application/octet-stream","x-name":encodeURIComponent(f.name||"")}}))):caches.delete("share-tg")}).catch(()=>{}).then(()=>Response.redirect("./?partage",303)));return}
  if(r.method!=="GET")return;
  // la page : la copie gardée tout de suite ; une nouvelle version arrive avec un nouveau sw.js, qui propose de recharger
  if(r.mode==="navigate"){e.respondWith(caches.match("index.html").then(c=>c||fetch(r)));return}
  // module de lecture d'image : gardé à part, il ne change pas avec les versions de l'appli
  if(u.origin===location.origin&&u.pathname.includes("/ocr/")){e.respondWith(caches.open(OCR).then(c=>c.match(r).then(h=>h||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
  // polices et fichiers de l'appli : la copie gardée d'abord
  if(u.origin===location.origin)e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>put(r,res))));
});
