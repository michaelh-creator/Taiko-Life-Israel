// Keeps the page of the game on the phone. Stands beside index.html; it works for that folder only.
// An opening gets the kept page at once. At the same moment the server is asked for a newer one, which is kept for the next opening: a player is at most ONE opening behind.
// Off for one phone: open the page once with ?nosw . Off for all: publish sw-off.js as sw.js.
// Whatever fails here (no room, no store, no answer): the page comes from the net, as without this file.
const BOX = 'taiko-page-1';
const PAGE = new URL('./', self.location).href;                 // the one address that is kept
const isPage = (req) => { if (req.mode !== 'navigate' || req.method !== 'GET') return false; const u = new URL(req.url); return !/[?&]nosw\b/.test(u.search) && (u.origin + u.pathname === PAGE || u.origin + u.pathname === PAGE + 'index.html'); };
const box = () => caches.open(BOX).catch(() => null);
// the newest page of the server, or null. Only a whole page with a good answer is kept; when there is no room it is still given to the player
async function newer(b) {
  try {
    const r = await fetch(PAGE, { cache: 'no-cache' });
    if (r.status !== 200 || r.redirected || !(r.headers.get('content-type') || '').includes('text/html')) return null;
    const text = await r.clone().text(); if (!text.includes('<i id="fileEnd"')) return null;      // cut short, or another page (the log-in page of a network)
    if (b) await b.put(PAGE, r.clone()).catch(() => {}); return r;
  } catch (e) { return null; }
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(box().then(newer)); });      // kept already at the first visit
self.addEventListener('activate', (e) => e.waitUntil((async () => { try { for (const k of await caches.keys()) if (k.startsWith('taiko-page-') && k !== BOX) await caches.delete(k); } catch (x) {} await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  if (!isPage(e.request)) return;                               // everything else goes to the net as always
  e.respondWith((async () => {
    const b = await box(), kept = b && await b.match(PAGE).catch(() => null);
    if (kept) { e.waitUntil(newer(b)); return kept; }
    return (await newer(b)) || fetch(e.request);
  })());
});
