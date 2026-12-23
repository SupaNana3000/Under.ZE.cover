// Garde l'appli sur le téléphone pour qu'elle marche sans internet.
// Les fichiers sont servis depuis le téléphone, puis mis à jour en arrière-plan :
// une nouvelle version apparaît à l'ouverture suivante.
const CACHE = 'undercover-8';
const FICHIERS = ['./', 'style.css', 'dessins.js', 'app.js', 'mots.json', 'manifest.webmanifest',
  'fonts/nunito.woff2', 'fonts/outfit.woff2', 'fonts/tiltneon.woff2', 'icons/icone-192.png', 'icons/icone-180.png'];
const POLICE = 'https://fonts.googleapis.com/css2?family=Titan+One&display=swap';

async function garderPolice(cache) {
  try {
    const css = await fetch(POLICE);
    if (!css.ok) return;
    const texte = await css.clone().text();
    await cache.put(POLICE, css);
    const urls = [...texte.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(async u => { const r = await fetch(u); if (r.ok) await cache.put(u, r); }));
  } catch { /* sans réseau : le titre prend la police de secours */ }
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })));
  await garderPolice(cache);
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const c of await caches.keys()) if (c.startsWith('undercover-') && c !== CACHE) await caches.delete(c);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const ici = url.origin === location.origin;
  if (!ici && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cle = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : e.request.url;
    const garde = await cache.match(cle);
    if (garde && !ici) return garde;
    const reseau = fetch(cle, ici ? { cache: 'no-cache' } : {}).then(async r => {
      if (r.ok && !r.redirected) await cache.put(cle, r.clone());
      return r;
    });
    if (garde) { e.waitUntil(reseau.catch(() => {})); return garde; }
    return reseau;
  })());
});
