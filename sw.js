/* TabuTR – Service Worker: çevrimdışı oynanabilirlik için uygulama dosyalarını önbelleğe alır. */
const CACHE = 'tabutr-v2.11.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/config.js',
  './js/utils.js',
  './js/theme.js',
  './js/confetti.js',
  './js/share.js',
  './js/bulkParser.js',
  './js/storage.js',
  './js/game.js',
  './js/charadesGame.js',
  './js/puppetGame.js',
  './js/traitorGame.js',
  './js/kimyaparGame.js',
  './js/timer.js',
  './js/sound.js',
  './js/router.js',
  './js/ui.js',
  './js/pwa.js',
  './js/data/defaultWords.js',
  './js/data/wordsEasy.js',
  './js/data/wordsMedium.js',
  './js/data/wordsHard.js',
  './js/data/wordsVeryHard.js',
  './js/data/charadesData.js',
  './js/data/puppetData.js',
  './js/data/traitorData.js',
  './js/data/kimyaparData.js',
  './js/screens/menu.js',
  './js/screens/settings.js',
  './js/screens/wordsets.js',
  './js/screens/setup.js',
  './js/screens/play.js',
  './js/screens/history.js',
  './js/screens/feedback.js',
  './js/screens/howtoplay.js',
  './js/screens/gameselect.js',
  './js/screens/charadesSetup.js',
  './js/screens/charadesPlay.js',
  './js/screens/charadesEditor.js',
  './js/screens/puppetSetup.js',
  './js/screens/puppetPlay.js',
  './js/screens/puppetEditor.js',
  './js/screens/traitorSetup.js',
  './js/screens/traitorPlay.js',
  './js/screens/kimyaparSetup.js',
  './js/screens/kimyaparPlay.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Önce önbellek, arka planda güncelle (stale-while-revalidate)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const res = await network;
      if (res) return res;
      if (req.mode === 'navigate') return cache.match('./index.html');
      return new Response('Çevrimdışı', { status: 503, statusText: 'Offline' });
    }),
  );
});
