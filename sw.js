const files=[["assets/index-CGxI4HoW.js","b24a8c0e7799c641d52ac831ed3637e857ca0cc6a0f5879b1b3790f43b6dd5bd"],["assets/index-DaTyuyNI.css","5da8386519be48621f0aae897fff5c5d047d3bb0dc8bbe31aced08be1ef60338"],["citrus.svg","fdd96d13c80f30a0b5c288e73adb3c4f159ef493746c3b6c08616b740a74f729"],["guide/index.html","7d95c9c6227c6e8d143e286658a8968a6f91f9f22f342e62e00f4d31a6ae6a80"],["icon-192.png","47c879f07da858c579df5b1397c51125a4be54816287675b90cf14ddd151496a"],["icon-512.png","d53ba7b05a7804000932219488943152def5acbff34cbffa1225c62cc1b41069"],["index.html","4d0988a22aafb859f573af5f243ac9fcd144fad7250b3f5237f3945da4713756"],["manifest.webmanifest","4bd01a05689dfdba9ca33ed90fd42c1489b412e1f047e2a9dcb5a459e7de0c37"],["o-proekte/index.html","96cd0c14f8bac3389271eb4406c043442fa97bcf53ce9431895fa785daf092ed"],["privacy/index.html","c99bdb86f2631d08df84e0e1561b1453f1035f25ed79cd6930e33820783495dc"],["sources/index.html","e1f775430360382d0ea7abe9ff1a9cc560df0b944cf6782574b46461db192dd8"]];
const release="4289c7e6a38d3d4f5aaaac6a2dda37a58e413c36d799bd4607823f20fc2d6324";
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
self.addEventListener('install',e=>e.waitUntil(installShell().catch(async error=>{
  await caches.delete(version);
  throw error;
})));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix) && k!==version).map(k=>caches.delete(k))))
));
self.addEventListener('fetch',e=>{
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const request = new URL(e.request.url);
  request.hash = '';
  const key = request.href.endsWith('/') ? request.href+'index.html' : request.href;
  if (!assets.has(key)) return;
  e.respondWith(caches.open(version).then(cache=>cache.match(key)).then(hit=>hit || fetch(e.request)));
});
