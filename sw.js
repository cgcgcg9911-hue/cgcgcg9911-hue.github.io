const V='masarifi-v31';
const CORE=['index.html','tailwind.js','icons.js'];
const EXTRA=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','favicon-32.png'];
const FONT=['fonts.googleapis.com','fonts.gstatic.com'];
// GitHub يرسل Vary: Accept-Encoding، وبدون ignoreVary قد لا يجد سفاري النسخة المحفوظة
const OPT={ignoreSearch:true,ignoreVary:true};
const OFFLINE='<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;text-align:center;padding:30vh 24px 0"><h2>لا يوجد اتصال بالإنترنت</h2><p>بياناتك محفوظة. افتح التطبيق مرة واحدة مع الإنترنت ليعمل بعدها بدونه.</p></body></html>';

async function add(c,f){
  const r=await fetch(new Request(f,{cache:'reload'}));
  if(!r.ok)throw new Error(f+' '+r.status);
  await c.put(f,r);
}
// الملفات الأساسية شرط للتثبيت: إن لم تصل كلها يبقى الإصدار السابق يعمل بملفاته
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(V);
  await Promise.all(CORE.map(f=>add(c,f)));
  await Promise.allSettled(EXTRA.map(f=>add(c,f)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('masarifi-')&&k!==V)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),root=new URL('./',self.location),mine=u.origin===root.origin&&u.pathname.startsWith(root.pathname);
  if(e.request.method!=='GET'||u.pathname.endsWith('/sw.js')||u.searchParams.has('fresh')||(!mine&&!FONT.includes(u.hostname)))return;
  const page=mine&&(e.request.mode==='navigate'||u.pathname===root.pathname);
  // الصفحة تُحفظ وتُطلب دائماً باسم واحد
  const key=page?new URL('index.html',root).href:e.request.url;
  const fresh=(async()=>{
    const r=await fetch(mine?new Request(key,{cache:'no-cache'}):e.request);
    if(r&&(r.type==='opaque'||(r.ok&&!r.redirected)))await (await caches.open(V)).put(key,r.clone());
    return r;
  })();
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith((async()=>{
    let m;
    try{m=await (await caches.open(V)).match(key,OPT)||await caches.match(key,OPT);}catch(x){}
    if(m)return m;
    try{return await fresh;}
    catch(x){return page?new Response(OFFLINE,{headers:{'Content-Type':'text/html; charset=utf-8'}}):Response.error();}
  })());
});
