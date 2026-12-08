import type {Source} from '#src/index.ts'

let registration: Promise<void> | undefined

const PROBE_TIMEOUT_MS = 5000
const PROBE_INTERVAL_MS = 100

/** Rejects if the promise does not settle in `ms` milliseconds. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  // oxlint-disable-next-line promise/avoid-new -- a timer
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error('The service worker does not start'))
    }, ms)
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

/** True when the service worker answers a `?fail` request with a 404. The
 * network sends `sw.js` with status 200. */
async function intercepts(): Promise<boolean> {
  const probe = `${import.meta.env.BASE_URL}sw.js?fail&probe=${Date.now()}`
  const response = await fetch(probe, {cache: 'no-store'})
  return response.status === 404
}

/**
 * Waits until the service worker gets the requests of this page. A page that
 * has no controller sends 'claim', for example after a reload that ignores
 * the cache. In Firefox, a page can have a controller before the worker gets
 * its requests.
 */
async function waitForIntercept(active: ServiceWorker | null): Promise<void> {
  const end = Date.now() + PROBE_TIMEOUT_MS
  // oxlint-disable-next-line no-await-in-loop -- each probe waits for the last
  while (!(await intercepts())) {
    if (Date.now() > end) {
      throw new Error('The service worker does not get the requests')
    }
    active?.postMessage('claim')
    // oxlint-disable-next-line no-await-in-loop, promise/avoid-new -- a delay
    await new Promise((resolve) => setTimeout(resolve, PROBE_INTERVAL_MS))
  }
}

/**
 * Registers `sw.js`, then waits until it controls the page. After this, a
 * same-origin URL with `?delay=<ms>` loads slowly, and a URL with `?fail`
 * fails.
 */
function registerServiceWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return Promise.reject(new Error('This page cannot use a service worker'))
  }
  const {serviceWorker} = navigator
  registration ??= serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .then(async () => {
      const ready = await withTimeout(serviceWorker.ready, PROBE_TIMEOUT_MS)
      await waitForIntercept(ready.active)
    })
    .catch((err: unknown) => {
      // The next call tries again.
      registration = undefined
      throw err
    })
  return registration
}

/** Adds a query parameter to the URL, before its fragment. */
function withParameter(url: string, parameter: string): string {
  const [path = '', ...fragment] = url.split('#')
  const separator = path.includes('?') ? '&' : '?'
  return [`${path}${separator}${parameter}`, ...fragment].join('#')
}

/**
 * Returns a URL for one story. The browser cache and the library cache use
 * the full URL, so stories do not share cached results. (The browser cache
 * ignores a fragment. Thus, this is a query parameter.)
 */
const fresh = (url: string, name: string): string =>
  withParameter(url, `case=${name}`)

let lastRun = 0

/** Gives a new number each time a story renders. Storybook calls this in a
 * loader. */
function newRun(): {run: number} {
  lastRun += 1
  return {run: lastRun}
}

/**
 * Adds the run number to a URL. The caches keep a result for the full life of
 * the page. With a new URL for each run, a story that renders again (for
 * example, after "Rerun") loads again, and shows its Loader again.
 */
const inRun = (url: string, run: unknown): string =>
  withParameter(url, `run=${String(run)}`)

/** Adds the run number to each URL in the list. A function stays the same. */
const sourcesInRun = (sources: readonly Source[], run: unknown): Source[] =>
  sources.map((source) =>
    typeof source === 'string' ? inRun(source, run) : source,
  )

/** Returns the URL with a delay. The service worker does the delay. */
const delayed = (url: string, ms: number): string =>
  withParameter(url, `delay=${ms}`)

/** Returns the URL with a failure. The service worker sends a 404 response. */
const broken = (url: string): string => withParameter(url, 'fail')

export {
  broken,
  delayed,
  fresh,
  inRun,
  newRun,
  registerServiceWorker,
  sourcesInRun,
}
