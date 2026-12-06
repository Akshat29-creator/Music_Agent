const CACHE_NAME = "cueclub-shell-v2";

function isLocalOrTunnelHost(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".trycloudflare.com") ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.clients.claim();

      if (isLocalOrTunnelHost(self.location.hostname)) {
        await self.registration.unregister();
      }
    })()
  );
});

// No fetch interception: dynamic SSR HTML and versioned Next.js assets must never be mixed across builds.
void CACHE_NAME;
