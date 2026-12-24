'use strict';
/* Bei jeder neuen Version hier UND in index.html (APP_VERSION) dieselbe Nummer eintragen. */
const VERSION = '1.1.0';
const PREFIX = 'espresso-app-';           // andere Seiten derselben github.io-Adresse bleiben unberührt
const CACHE = PREFIX + VERSION;
const DATEIEN = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    for (const datei of DATEIEN) {
      const antwort = await fetch(datei + '?v=' + VERSION, {cache: 'reload'});
      if (!antwort.ok) throw new Error(datei + ': ' + antwort.status);
      /* Passt index.html (noch) nicht zu dieser Version, bleibt die alte App aktiv und es wird später erneut versucht. */
      if (datei === './index.html' && !(await antwort.clone().text()).includes(`APP_VERSION = '${VERSION}'`)) throw new Error('index.html hat eine andere Version');
      await cache.put(datei, antwort);
    }
  } catch (fehler) { await caches.delete(CACHE); throw fehler; }
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const treffer = e.request.mode === 'navigate' ? await cache.match('./index.html') : await cache.match(e.request, {ignoreSearch: true});
    return treffer || fetch(e.request);
  })());
});
