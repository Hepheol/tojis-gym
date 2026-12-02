# Construit l'appli installable (index.html, sw.js, manifeste) dans ce dépôt, à partir de l'appli Claude.
# Usage : python3 outils/build.py [chemin de l'appli Claude, par défaut /mnt/project-files/app/index.html]
import hashlib, os, json, sys
OUT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
SRC=sys.argv[1] if len(sys.argv)>1 else '/mnt/project-files/app/index.html'
s=open(SRC).read()
# polices servies avec l'appli, pour qu'elles marchent sans réseau
gl='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">'
assert s.count(gl)==1; s=s.replace(gl,'<link href="fonts/base.css" rel="stylesheet">')
v2='l.href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600;700&display=swap"'
assert s.count(v2)==1; s=s.replace(v2,'l.href="fonts/v2.css"')
assert 'googleapis' not in s

# séances types et exercices de Quentin proposés d'office au premier lancement
st=json.dumps(json.load(open(OUT+'outils/starter.json')),ensure_ascii=False,separators=(',',':'))
anchor='S.templates=S.templates||[];'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'if(!window.claude)try{const ST='+st+';if(!S.settings.starter&&!S.templates.length&&!Object.keys(S.sessions||{}).length){const own=S.ex.filter(e=>!/^d\\d+$/.test(e.id)&&!ST.ex.some(x=>x.id===e.id));S.ex=[...ST.ex,...own];S.templates=ST.templates;S.settings.starter=2;localStorage.setItem("fonte",JSON.stringify(S))}if(S.settings.starter===1){const j=S.templates.find(t=>t.id==="g-tpl-jambes");if(j)delete j.pause;S.settings.starter=2;localStorage.setItem("fonte",JSON.stringify(S))}}catch(e){}',1)
head='''<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#130f1a">
<link rel="icon" href="icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Toji's Gym">
<meta name="apple-mobile-web-app-status-bar-style" content="default">'''
a='<meta name="viewport" content="width=device-width,initial-scale=1">'
assert s.count(a)==1; s=s.replace(a,head,1)
reg='''<script>if("serviceWorker" in navigator)addEventListener("load",()=>{const sw=navigator.serviceWorker;let had=!!sw.controller,shown=false;
  /* cherche une nouvelle version à chaque retour dans l'appli, et toutes les heures */
  sw.register("sw.js",{updateViaCache:"none"}).then(r=>{const chk=()=>r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")chk()});setInterval(chk,36e5)}).catch(()=>{});
  /* nouvelle version installée : un bouton propose de recharger (jamais de rechargement forcé pendant une séance) */
  sw.addEventListener("controllerchange",()=>{if(!had){had=true;return}if(shown)return;shown=true;const b=document.createElement("button");b.type="button";b.textContent="Nouvelle version prête : toucher pour mettre à jour";
    b.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;max-width:calc(100vw - 32px);padding:11px 18px;border:0;border-radius:999px;background:var(--red,#8b5cf6);color:#fff;font:600 14px/1.2 Inter,system-ui,sans-serif;box-shadow:0 6px 24px #0007";
    b.onclick=()=>location.reload();document.body.append(b)});
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}});</script>
</body>'''
i=s.rindex('</body>'); s=s[:i]+reg+s[i+7:]
open(OUT+'index.html','w').write(s)
ver=hashlib.sha1(s.encode()+b''.join(open(OUT+n,'rb').read() for n in ('icon-192.png','icon-512.png','apple-touch-icon.png','icon-maskable-512.png'))).hexdigest()[:10]  # une icône changée doit aussi changer la version du cache
FL=sorted(f for f in os.listdir(OUT+'fonts') if f.endswith('-latin.woff2'))
json.dump({"name":"Toji's Gym","short_name":"Toji's Gym","description":"Carnet d'entraînement : musculation et cardio.","lang":"fr","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#130f1a","theme_color":"#130f1a",
  # partager une activité (GPX, TCX, capture) depuis Coros, Strava ou la galerie vers l'appli installée
  "share_target":{"action":"partage","method":"POST","enctype":"multipart/form-data","params":{"title":"title","text":"text","files":[{"name":"f","accept":["application/gpx+xml","application/vnd.garmin.tcx+xml","application/xml","text/xml","application/octet-stream","image/*",".gpx",".tcx"]}]}},
  "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
  open(OUT+'manifest.webmanifest','w'), ensure_ascii=False, indent=1)
sw='''// Toji's Gym : marche sans réseau. Version %s
const OCR="ocr-6.0.1",V="tg-%s",CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","fonts/base.css","fonts/v2.css",%s];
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
'''%(ver,ver,','.join('"fonts/'+f+'"' for f in FL))
open(OUT+'sw.js','w').write(sw)
print('built', ver)
