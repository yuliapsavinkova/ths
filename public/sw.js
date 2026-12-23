self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));

      const openClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: false,
      });

      await self.registration.unregister();

      for (const client of openClients) {
        if ('navigate' in client) {
          try {
            await client.navigate(client.url);
          } catch (_err) {
            // Ignore navigation errors on closing or restricted tabs
          }
        }
      }
    })(),
  );
});
