// The service worker of the cases and the playground. It changes the response
// to a same-origin request that has one of these query parameters:
//
// - `delay=<ms>`: waits <ms> milliseconds, then sends the real response.
// - `fail`: sends a 404 response. Nothing goes to the network.
//
// Thus, a story or a user can make a slow or broken image with no server.

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// A page that has no controller sends 'claim'. For example, after a reload
// that ignores the cache (Shift+Reload).
self.addEventListener('message', (event) => {
  if (event.data === 'claim') event.waitUntil(self.clients.claim())
})

/** Waits for the delay. If the request stops, the wait stops. */
function wait(ms, signal) {
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, {once: true})
  })
}

async function respond(request, url, delay, fail) {
  await wait(delay, request.signal)
  if (fail) return new Response(null, {status: 404, statusText: 'Not Found'})
  url.searchParams.delete('delay')
  // Keep the mode, the credentials, the headers and the signal of the request.
  return fetch(new Request(url, request))
}

self.addEventListener('fetch', (event) => {
  const {request} = event
  // A page URL can have these parameters too, for example in the playground.
  if (request.mode === 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  const delay = url.searchParams.get('delay')
  const fail = url.searchParams.has('fail')
  // Other requests go to the network as usual.
  if (delay === null && !fail) return

  event.respondWith(
    respond(request, url, Math.max(0, Number(delay) || 0), fail),
  )
})
