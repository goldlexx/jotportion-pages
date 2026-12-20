const files=[["assets/index-BsSJnpAZ.js","b1b649057d1c94868a84e990cc6086a3f602527314467b39d6c44a1d31d18011"],["assets/index-CbZpdDdn.css","6ac22af5b523c8554a6bf658b3b1db62b67134e32ea469f3cfe704cab4235c34"],["assets/photo-jEOAFtH6.js","4b519011c3fc887c9d34683f5731f2e58a3e1142b5ad012a09d86117eba53fc2"],["assets/photo-worker-qY-xllzJ.js","87217d7929da418e6333f08a4a955d8e9c43a89dd5558b5314074607380467ef"],["citrus.svg","fdd96d13c80f30a0b5c288e73adb3c4f159ef493746c3b6c08616b740a74f729"],["google0189880190f5cf63.html","f84e7346ff337de7b439b529ae0730f473b6a04f1f3e4d87859a10e7e8e26917"],["guide/index.html","008b117447e65f71466586e7777ca09206c6b755a57420c093a438eb7e0ecbc1"],["icon-192.png","47c879f07da858c579df5b1397c51125a4be54816287675b90cf14ddd151496a"],["icon-512.png","d53ba7b05a7804000932219488943152def5acbff34cbffa1225c62cc1b41069"],["index.html","f898e854f52a82652a98da624f3b11ebbd145ab2caa6c1909a4b76d8ff663d25"],["manifest.webmanifest","4bd01a05689dfdba9ca33ed90fd42c1489b412e1f047e2a9dcb5a459e7de0c37"],["o-proekte/index.html","25cd922e5d64dfbea83af9496074292f0b8aef43b11a2957f60ac1522bff31ba"],["privacy/index.html","71500a9f0950dd885cde32f3846ccacb3331a9e289fb04c280edc6d1190a4e8a"],["sources/index.html","51f89daef2373b09920587e2f5770d1f0b8c6e0d2f0c2d9e4a690d3463b8b923"],["yandex_1c7f0fd221d6c77e.html","cbb59e573ec3e3a7f158e90dae54fb7e4e5506ae99a9c6a9efe01d01f7e207c4"]];
const release="5cf142e0c94a2718b9ad6e0e1602187142b4a15680d47185600c963c6d00e49b";
const scope = self.registration.scope;
const prefix = 'jotportion-shell-' + new URL(scope).pathname + ':';
const version = prefix + release;
const assets = new Map(files.map(([path, digest]) => [new URL(path, scope).href, digest]));
async function installShell() {
  const cache = await caches.open(version);
  for (const [url, expected] of assets) {
    const canonical = url.endsWith('/index.html') ? url.slice(0,-10) : url;
    const response = await fetch(canonical,{cache:'no-store',credentials:'same-origin',redirect:'error',mode:'same-origin'});
    if (response.status !== 200 || response.url !== canonical) throw Error('Asset unavailable');
    const digest = await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
    const actual = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    if (actual !== expected) throw Error('Asset mismatch');
    await cache.put(url,response);
  }
}
self.addEventListener('install',e=>e.waitUntil(
  installShell().then(()=>self.skipWaiting()).catch(async error=>{
    await caches.delete(version);
    throw error;
  })
));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys = await caches.keys();
  const stale = keys.filter(k=>k.startsWith(prefix) && k!==version);
  await Promise.all(stale.map(k=>caches.delete(k)));
  await self.clients.claim();
  if (stale.length) {
    setTimeout(()=>{
      void self.clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
        for (const w of windows) void w.navigate(w.url).catch(()=>{});
      });
    }, 0);
  }
})()));
self.addEventListener('fetch',e=>{
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const request = new URL(e.request.url);
  request.hash = '';
  if (request.origin === self.location.origin && request.pathname.includes('/ort/')) {
    e.respondWith(caches.open('jotportion-ort-v1').then(cache=>cache.match(e.request)).then(hit=>hit || fetch(e.request)));
    return;
  }
  const key = request.href.endsWith('/') ? request.href+'index.html' : request.href;
  if (!assets.has(key)) return;
  e.respondWith(caches.open(version).then(cache=>cache.match(key)).then(hit=>hit || fetch(e.request)));
});
