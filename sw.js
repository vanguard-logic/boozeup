/* BoozeUp: keeps the last page on this phone, so BoozeUp also opens without internet.
   With internet the newest page is always used. The Control Panel is never kept. (c) 2026 Vanguard Logic Development */
const C='boozeup-page-1',F='boozeup-font-1',PAGES=['index.html','demo.html','lite.html','pro.html','enterprise.html','custom.html'],WAIT=6000;
const name=u=>{const n=u.pathname.split('/').pop();return n===''?'index.html':n.includes('.')?n:n+'.html'};
const key=n=>new Request(new URL(n,self.registration.scope).href);
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('boozeup-')&&x!==C&&x!==F).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* a page is kept only when it arrived complete */
async function keep(n,r){const b=await r.clone().blob();if(r.ok&&!r.redirected&&b.size>500&&/html|json|image|javascript/.test(r.headers.get('content-type')||''))await (await caches.open(C)).put(key(n),r.clone())}
async function page(e,n){const old=await (await caches.open(C)).match(key(n));
const net=fetch(e.request).then(r=>{if(r.ok)e.waitUntil(keep(n,r.clone()).catch(()=>{}));return r});
if(!old)return net;
return Promise.race([net.then(r=>r.status>=500?old:r).catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),WAIT))])}
async function font(e){const c=await caches.open(F),old=await c.match(e.request);if(old)return old;const r=await fetch(e.request);if(r.ok||r.type==='opaque')e.waitUntil(c.put(e.request,r.clone()).catch(()=>{}));return r}
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
if(u.origin===location.origin){const n=name(u);if((e.request.mode==='navigate'&&PAGES.includes(n)&&u.pathname.startsWith(new URL(self.registration.scope).pathname)&&!u.pathname.slice(new URL(self.registration.scope).pathname.length).includes('/'))||/^(icon-.*\.png|manifest.*\.json)$/.test(n))e.respondWith(page(e,n));return}
if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')e.respondWith(font(e))});
self.addEventListener('message',e=>{const n=name(new URL(String(e.data||''),self.registration.scope));if(!PAGES.includes(n))return;
e.waitUntil((async()=>{if(await (await caches.open(C)).match(key(n)))return;const r=await fetch(key(n).url);await keep(n,r)})().catch(()=>{}))});
