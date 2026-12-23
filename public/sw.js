/* public/sw.js
   Fearne Hub service worker.

   - On install it saves the whole hub (every page and game), so all of it
     works with no signal. The list of files is filled in by vite.config.js at
     build time.
   - Navigations: network-first, falling back to the saved index.html when
     offline (this is what makes React Router routes work with no signal).
     GitHub Pages answers a deep link like /games with a 404 page, so any
     failed answer is swapped for index.html too.
   - Static assets: cache-first. Vite's hashed filenames mean a new deploy
     asks for new files.
   - Cross-origin requests (Supabase REST/realtime, Google Fonts CDN) are left
     completely alone.
   - /carve/ (CARVE's Godot web build) and /emberdelve/ (Emberdelve's Vite
     build) are pushed in by their own repos and left alone: cache-first
     could pin an old build forever.
   - /wardrobe/ is one self-contained page. It is saved under its own address,
     never as the hub's index.html.

   The build fingerprint below changes on every deploy that changes the hub,
   and the activate step then deletes the old cache. CACHE_VERSION no longer
   needs bumping by hand, but keep the line: the emberdelve repo's workflow
   edits the number when it copies a build in. */

const CACHE_VERSION = 'fearne-hub-v52';

const BUILD_ID = '__BUILD_ID__';
const PRECACHE = ['__PRECACHE__'];
const CACHE = `${CACHE_VERSION}-${BUILD_ID}`;
const SEPARATE_APPS = ['/carve/', '/emberdelve/'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // index.html is the one file offline can't do without; the rest are
      // saved one by one so a single hiccup doesn't lose them all.
      const page = await fetch('/', { cache: 'no-cache' });
      if (!page.ok) throw new Error('Could not save the hub for offline use');
      await cache.put('/index.html', page);
      await Promise.all(PRECACHE.map((file) => cache.add(file).catch(() => {})));
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('fearne-hub-') && k !== CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function hubPage(req) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(req);
    if (fresh.ok) {
      cache.put('/index.html', fresh.clone());
      return fresh;
    }
    // e.g. /carve being sent on to /carve/
    if (fresh.type === 'opaqueredirect') return fresh;
  } catch {
    // No signal: use the saved copy below.
  }
  return (await cache.match('/index.html')) || fetch('/index.html');
}

async function wardrobePage(req) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(req);
    if (fresh.ok) cache.put('/wardrobe/', fresh.clone());
    return fresh;
  } catch {
    return (await cache.match('/wardrobe/')) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only handle same-origin requests. Supabase and font CDNs pass straight through.
  if (url.origin !== self.location.origin) return;
  if (SEPARATE_APPS.some((path) => url.pathname.startsWith(path))) return;

  if (req.mode === 'navigate') {
    event.respondWith(url.pathname.startsWith('/wardrobe') ? wardrobePage(req) : hubPage(req));
    return;
  }

  // Static assets: cache-first, fill the cache on a miss.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // ignoreVary: the page asks for its script with other headers than the
      // install step did, and it's the same file either way.
      const cached = await cache.match(req, { ignoreVary: true });
      if (cached) return cached;
      const fresh = await fetch(req);
      if (fresh.status === 200 && fresh.type === 'basic') cache.put(req, fresh.clone());
      return fresh;
    })(),
  );
});

// Web Push: shows a notification for whatever JSON payload the `notify`
// Edge Function sent ({ title, body, url }), and routes a click on it to
// that url in an existing tab if one's open, else a new one.
self.addEventListener('push', (event) => {
  let payload = { title: 'Fearne Hub', body: '' };
  try {
    payload = event.data ? event.data.json() : payload;
  } catch {
    payload.body = event.data ? event.data.text() : '';
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || 'Fearne Hub', {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: payload.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = clientsList.find((c) => c.url.startsWith(self.location.origin));
      if (existing) {
        existing.navigate(url);
        existing.focus();
      } else {
        self.clients.openWindow(url);
      }
    })(),
  );
});
