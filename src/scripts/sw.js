import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { clientsClaim, setCacheNameDetails } from 'workbox-core';

// Atur nama cache kustom
setCacheNameDetails({
  prefix: 'story-app',
  suffix: 'v1',
  precache: 'precache',
  runtime: 'runtime',
});

// Memaksa Service Worker baru untuk aktif lebih cepat
self.skipWaiting();
clientsClaim();

// Precache semua file App Shell (HTML, CSS, JS) yang disuntikkan oleh Webpack.
// Placeholder '__WB_MANIFEST' akan diganti saat build.
precacheAndRoute(self.__WB_MANIFEST);

// Runtime Caching untuk Google Fonts
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  new StaleWhileRevalidate({
    cacheName: 'google-fonts-cache',
  }),
);

// Runtime Caching untuk Gambar API (story.photoUrl)
// Menggunakan strategi CacheFirst: ambil dari cache dulu,
// jika tidak ada, baru ambil dari network dan simpan ke cache.
registerRoute(
  // Cek apakah URL adalah gambar dari API
  ({ url }) => url.hostname === 'story-api.dicoding.dev' && url.pathname.startsWith('/images/'),
  new CacheFirst({
    cacheName: 'story-images-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60, 
        maxAgeSeconds: 30 * 24 * 60 * 60, 
      }),
    ],
  }),
);

// Runtime Caching untuk gambar placeholder
registerRoute(
  ({ url }) => url.hostname === 'placehold.co',
  new CacheFirst({
    cacheName: 'placeholder-images-cache',
  }),
);

// --- Logika Push Notification ---

self.addEventListener('push', (event) => {
  console.log('Push event received:', event);
  let data;
  try {
    data = event.data.json();
  } catch (e) {
    data = {
      title: 'New Notification',
      options: { body: event.data.text() },
    };
  }

  const title = data.title;
  const options = {
    body: data.options.body,
    icon: './images/logo-192.png',
    badge: './images/logo-192.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.options.url || '/',
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data.url;

  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientsArr) => {
      const windowIsFocused = clientsArr.some((client) => client.focused);
      if (!windowIsFocused) {
        clients.openWindow(urlToOpen);
      }
    })
  );
});