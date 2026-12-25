/* 有網路就拿最新版，沒網路用上次的；只清自己（dizhu- 開頭）的舊快取 */
var C='dizhu-f126cc20f9', F=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-180.png'];
self.addEventListener('install',function(e){ self.skipWaiting(); e.waitUntil(caches.open(C).then(function(c){ return c.addAll(F); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(x){ return x.indexOf('dizhu-')===0&&x!==C; }).map(function(x){ return caches.delete(x); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){
  var r=e.request, u=new URL(r.url); if(r.method!=='GET'||u.pathname.indexOf('/model/')>=0) return;   /* 模型由頁面自己存（dzmodel-），改版不必重抓 */
  var font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if(u.origin!==location.origin&&!font) return;
  var key=r.mode==='navigate'?'./':r;
  e.respondWith(fetch(r).then(function(x){ if(x.ok||x.type==='opaque'){ var y=x.clone(); e.waitUntil(caches.open(C).then(function(c){ return c.put(key,y); })); } return x; }).catch(function(){ return caches.match(key); }));
});
