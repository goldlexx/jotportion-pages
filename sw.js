const files=[["assets/index-1bbFBDqr.js","eb74e065e9271ab0995e9099b92aaefffcebafacc6c640fb40669fb553dbd14c"],["assets/index-3Z53pj5f.css","1787b3d336ec22a9bd17713a61eed3d1e663e6cfe28144155c04b563e1fdf122"],["assets/photo-DU2W2l5x.js","e4dbdf5e6bcc819797ec6f08647c5a3a4945de818b3f86229ebf7fc6899d883a"],["assets/photo-worker-BgTKXFF1.js","aec4bd735cf04c5ab6a3945005713cf3c0ab381877003672551fd16da907a154"],["citrus.svg","fdd96d13c80f30a0b5c288e73adb3c4f159ef493746c3b6c08616b740a74f729"],["guide/index.html","cacfdde387335b699735e205e427d6456bd6636d4fc36d08a081d9c070ef2b71"],["icon-192.png","47c879f07da858c579df5b1397c51125a4be54816287675b90cf14ddd151496a"],["icon-512.png","d53ba7b05a7804000932219488943152def5acbff34cbffa1225c62cc1b41069"],["index.html","e88ee6e980576405f5d0d600752148b7c02221466e4cdbd17ec108dfa97efb59"],["manifest.webmanifest","4bd01a05689dfdba9ca33ed90fd42c1489b412e1f047e2a9dcb5a459e7de0c37"],["o-proekte/index.html","ef7d2714e1609ad631326ed861e3d514cc0768b157d6421d557373e1caecb333"],["privacy/index.html","3e98c0b8f9168393977c1955e29408b8a45d79fec129172375fcbff30f39a6aa"],["sources/index.html","57e176f74b2cf3e22bbd52c0b8342b18b97502407e931d74fa0fb42b02dd0ddc"]];
const release="a448d9c0834f1cc02465ba1b2fea32431cd5ed3eb7adfb4cfaf3666c1eeacf02";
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
