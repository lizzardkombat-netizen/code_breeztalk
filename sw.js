// Service Worker для BreezTalk - поддержка работы без интернета
const CACHE_NAME = 'breztalk-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico.png',
  '/uploads/breeztalk-avatar.svg',
  '/socket.io/socket.io.js'
];

// Установка Service Worker и кэширование файлов
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Cache opened');
      return cache.addAll(URLS_TO_CACHE).catch(err => {
        console.log('Cache addAll error:', err);
        // Продолжаем даже если какие-то файлы не загрузились
        return Promise.resolve();
      });
    })
  );
  self.skipWaiting();
});

// Активация Service Worker и очистка старого кэша
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Перехват запросов - сначала кэш, потом сеть
self.addEventListener('fetch', event => {
  // Пропускаем WebSocket запросы
  if (event.request.url.includes('socket.io')) {
    return;
  }

  // Для GET запросов: сначала кэш, потом сеть
  if (event.request.method === 'GET') {
    event.respondWith(
      caches.match(event.request).then(response => {
        // Если есть в кэше, возвращаем из кэша
        if (response) {
          return response;
        }

        // Иначе пытаемся получить из сети
        return fetch(event.request).then(response => {
          // Если ответ успешен, сохраняем в кэш
          if (!response || response.status !== 200 || response.type === 'error') {
            return response;
          }

          // Создаём копию ответа для кэширования
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });

          return response;
        }).catch(() => {
          // Если сеть недоступна, пытаемся вернуть из кэша
          return caches.match(event.request).then(response => {
            if (response) {
              return response;
            }
            // Если нет в кэше - возвращаем заглушку для HTML
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('/index.html');
            }
            return new Response('Offline - Resource not available', {
              status: 503,
              statusText: 'Service Unavailable',
              headers: new Headers({
                'Content-Type': 'text/plain'
              })
            });
          });
        });
      })
    );
  }
});

// Обработка push уведомлений
self.addEventListener('push', event => {
  let notificationData = {
    title: 'BreezTalk',
    body: 'Новое сообщение',
    icon: '/favicon.ico.png',
    data: {}
  };

  if (event.data) {
    try {
      notificationData = event.data.json();
    } catch (e) {
      notificationData.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: '/favicon.ico.png',
      data: notificationData.data,
      tag: 'breztalk-notification',
      requireInteraction: false
    })
  );
});

// Обработка клика на уведомление
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const urlToOpen = new URL('/', self.location).href;

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(windowClients => {
      // Проверяем, открыто ли окно BreezTalk
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // Если окно не открыто, открываем новое
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Обработка закрытия уведомления
self.addEventListener('notificationclose', event => {
  console.log('Notification closed:', event.notification.tag);
});
