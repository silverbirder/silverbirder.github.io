/* eslint-env serviceworker */
const site = new URL(self.registration.scope);
const home = site.href;
const offline = new URL('offline.html', site).href;
const prefix = `jibun-note:${site.pathname}:`;
const pageCache = `${prefix}pages-v1`;
const assetCache = `${prefix}assets-v1`;
const installedCaches = new Set([pageCache, assetCache]);
const offlinePages = new Set([home, offline]);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(pageCache).then((cache) => cache.addAll([...offlinePages])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

async function activate() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(prefix) && !installedCaches.has(name))
      .map((name) => caches.delete(name)),
  );
  await self.clients.claim();
}

function publicPage(path) {
  return (
    path === '' || path === 'blog/' || path === 'me/' || /^blog\/contents\/[^/]+\/$/u.test(path)
  );
}

function staticAsset(path) {
  return (
    path.startsWith('_astro/') || path.startsWith('fonts/') || path === 'silverbirder-avatar.png'
  );
}

function isCacheable(response) {
  return (
    response.status === 200 &&
    !response.redirected &&
    !/\b(?:no-store|private)\b/iu.test(response.headers.get('Cache-Control') ?? '')
  );
}

async function save(cache, request, response, limit) {
  await cache.put(request, response.clone());
  const entries = (await cache.keys()).filter(({ url }) => !offlinePages.has(url));
  const expired = entries.slice(0, Math.max(0, entries.length - limit));
  await Promise.all(expired.map((entry) => cache.delete(entry)));
}

async function networkFirst(request, name, limit, fallback) {
  const cache = await caches.open(name).catch(() => undefined);
  try {
    const response = await fetch(request);
    if (cache && isCacheable(response))
      await save(cache, request, response, limit).catch(() => undefined);
    return response;
  } catch {
    const saved = await cache?.match(request);
    if (saved) return saved;
    return (fallback && (await cache?.match(fallback))) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(home) || request.headers.has('Range'))
    return;
  const url = new URL(request.url);
  const path = url.pathname.slice(site.pathname.length);
  if (request.mode === 'navigate' && !url.search && publicPage(path)) {
    event.respondWith(networkFirst(request, pageCache, 24, offline));
  } else if (request.mode !== 'navigate' && staticAsset(path)) {
    event.respondWith(networkFirst(request, assetCache, 64));
  }
});
