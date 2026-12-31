const CACHE_NAME = 'agri-marketplace-v1';

self.addEventListener('install', (event) => {
  // Skip waiting so the service worker becomes active immediately
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Claim all clients immediately so the SW controls the page right away
  clients.claim();
});

// Network-only fetch: always go to the network, never cache
self.addEventListener('fetch', (event) => {
  // For API calls, OTPs, and Razorpay payments, always fetch from network
  if (event.request.url.includes('/api/') ||
      event.request.url.includes('razorpay') ||
      event.request.url.includes('otp') ||
      event.request.url.includes('verify') ||
      event.request.method === 'POST') {
    event.respondWith(fetch(event.request));
    return;
  }

  // For other requests, still network-first but with a fallback
  event.respondWith(fetch(event.request));
});