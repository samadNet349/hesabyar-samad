
/* Hesabyar Service Worker - Version 29.03 */
'use strict';

var CACHE_NAME = 'hesabyar-v29.03';
var APP_URL = new URL('./index.html', self.registration.scope).toString();

/* Support immediate activation from index.html */
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return fetch(APP_URL, { cache: 'reload' })
          .then(function (response) {
            if (!response || !response.ok) {
              throw new Error('Could not load index.html');
            }
            return cache.put(APP_URL, response);
          });
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (names) {
        return Promise.all(names.map(function (name) {
          if (
            name.indexOf('hesabyar-') === 0 &&
            name !== CACHE_NAME
          ) {
            return caches.delete(name);
          }
          return Promise.resolve(false);
        }));
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;

  if (request.method !== 'GET') return;

  var url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();

            caches.open(CACHE_NAME)
              .then(function (cache) {
                cache.put(APP_URL, copy);
              });
          }

          return response;
        })
        .catch(function () {
          return caches.match(APP_URL)
            .then(function (cached) {
              if (cached) return cached;

              return new Response(
                '<!doctype html><html lang="fa" dir="rtl">' +
                '<meta charset="utf-8">' +
                '<title>حسابیار</title>' +
                '<body><p>برای اجرای حسابیار به اینترنت متصل شوید.</p></body></html>',
                {
                  status: 503,
                  headers: {
                    'Content-Type': 'text/html; charset=utf-8'
                  }
                }
              );
            });
        })
    );

    return;
  }

  event.respondWith(
    caches.match(request)
      .then(function (cached) {
        if (cached) return cached;

        return fetch(request)
          .then(function (response) {
            if (
              response &&
              response.ok &&
              response.type === 'basic'
            ) {
              var copy = response.clone();

              caches.open(CACHE_NAME)
                .then(function (cache) {
                  cache.put(request, copy);
                });
            }

            return response;
          });
      })
  );
});
