/* HABIT27 Service Worker — Push Notifications & Reminder Click Routing */
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {
    title: 'HABIT27 Reminder',
    body: 'Time to check in on your 2027 routine.',
    tag: 'habit27-reminder',
    url: '/',
  }
  try {
    if (event.data) {
      const parsed = event.data.json()
      payload = { ...payload, ...parsed }
    }
  } catch {
    if (event.data) payload.body = event.data.text()
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: payload.tag || 'habit27-reminder',
      renotify: false,
      data: { url: payload.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = event.notification?.data?.url || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus()
          if (targetUrl.startsWith('/#') && 'postMessage' in client) {
            client.postMessage({ type: 'NAVIGATE_VIEW', hash: targetUrl.slice(2) })
          }
          return undefined
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl)
      return undefined
    }),
  )
})

self.addEventListener('message', (event) => {
  const msg = event.data
  if (msg && msg.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(msg.title || 'HABIT27', {
        body: msg.body || '',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: msg.tag || 'habit27-local',
        renotify: false,
        data: { url: msg.url || '/' },
      }),
    )
  }
})
