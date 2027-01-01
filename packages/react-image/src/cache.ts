import ImageLoadError from '#src/imageLoadError.ts'
import {markCancelled, trackLoad} from '#src/warnUnstableSource.ts'

type CrossOrigin = '' | 'anonymous' | 'use-credentials'

/**
 * A function Source. It resolves with a URL that `<img>` can show, for
 * example a `blob:` URL. It rejects when it cannot get the image. Do not
 * revoke the URL, because the cache keeps it.
 */
type SourceFunction = (options: {signal: AbortSignal}) => Promise<string>

/** A URL, or a function that gives a URL. */
type Source = string | SourceFunction

type LoadOptions = {decode: boolean; crossOrigin: CrossOrigin | undefined}

/** The result of a load. The promise of an entry never rejects. */
type LoadResult =
  | {status: 'loaded'; src: string}
  | {status: 'failed'; error: ImageLoadError}

/** The value of the entry promise. A cancelled load is not a Load failure. */
type Settled = LoadResult | {status: 'cancelled'}

/** A cache entry. `result` is undefined while the load is pending. */
type CacheEntry = {
  promise: Promise<Settled>
  result: LoadResult | undefined
  /** Aborts the load and the signal that the function Sources get. */
  controller: AbortController
  /** When true, the load is never cancelled. `useImage` sets this. */
  kept: boolean
  /** When true, a render has taken the settled result. `useLoadResult` sets
   * this after `use()` returns. */
  read: boolean
}

/** Loads one URL. It rejects when the URL does not load. */
type Load = (url: string, signal: AbortSignal) => Promise<void>

// The time to wait after the last watcher stops, before the cancel. In this
// time, a component can mount again with the same key and keep the load.
const CANCEL_DELAY_MS = 500

// After this number of cancels for one key, the load always finishes. This
// stops a mount and unmount loop that loads the same image again and again.
const MAX_CANCELS = 3

// The number of keys that `cancelCounts` keeps. The oldest key goes first.
const MAX_CANCEL_COUNT_KEYS = 1000

// The number of entries that the cache keeps. The oldest entry goes first. A
// removed entry costs one more load and decode, and the browser cache usually
// serves the file again.
const MAX_CACHE_ENTRIES = 1000

const cache = new Map<string, CacheEntry>()
const cancelCounts = new Map<string, number>()
// The number of mounted components that need the load of each key.
const watchers = new Map<string, number>()
// The cancel timer of each key, after its last watcher stops.
const cancelTimers = new Map<string, ReturnType<typeof setTimeout>>()

// Each function Source gets a number. The cache key uses the number, so the
// identity of the function is part of the key.
const functionIds = new WeakMap<SourceFunction, number>()
let nextFunctionId = 0

/** Removes each entry whose key has the function Source with this number. */
function removeFunctionEntries(id: number): void {
  for (const key of cache.keys()) {
    const [ids] = JSON.parse(key) as [unknown[]]
    if (ids.includes(id)) {
      cache.delete(key)
      cancelCounts.delete(key)
    }
  }
}

// After the garbage collector removes a function Source, no code can make its
// keys again. Thus its entries are removed.
const collected = new FinalizationRegistry(removeFunctionEntries)

function functionId(source: SourceFunction): number {
  let id = functionIds.get(source)
  if (id === undefined) {
    id = nextFunctionId
    nextFunctionId += 1
    functionIds.set(source, id)
    collected.register(source, id)
  }
  return id
}

/** Makes a Source list from `src`, and removes empty Sources. */
function normalizeSources(
  src: Source | readonly Source[] | null | undefined,
): Source[] {
  const list: readonly unknown[] = Array.isArray(src) ? src : [src]
  return list.filter(
    (source): source is Source =>
      typeof source === 'function' ||
      (typeof source === 'string' && source !== ''),
  )
}

/**
 * Makes the cache key. The key includes the options that change the load.
 * `crossOrigin=""` is the same as `"anonymous"`. A URL is a string in the key,
 * and a function Source is a number, so they cannot be the same.
 */
function cacheKey(sources: Source[], options: LoadOptions): string {
  const crossOrigin =
    options.crossOrigin === '' ? 'anonymous' : (options.crossOrigin ?? null)
  const ids = sources.map((source) =>
    typeof source === 'function' ? functionId(source) : source,
  )
  return JSON.stringify([ids, options.decode, crossOrigin])
}

/** Gets the URL of a Source. A function Source must give a URL. */
async function resolveUrl(
  source: Source,
  signal: AbortSignal,
): Promise<string> {
  if (typeof source === 'string') return source
  const url: unknown = await source({signal})
  if (typeof url !== 'string' || url === '') {
    throw new TypeError('react-image: a function Source must resolve to a URL')
  }
  return url
}

/**
 * Tries each Source in order. Resolves with the first Source that loads. If
 * the signal aborts, it stops and resolves with `cancelled`.
 */
async function loadFirst(
  sources: Source[],
  load: Load,
  signal: AbortSignal,
): Promise<Settled> {
  const errors: unknown[] = []
  for (const source of sources) {
    try {
      // The Sources must load one at a time, in order.
      // oxlint-disable-next-line no-await-in-loop
      const src = await resolveUrl(source, signal)
      signal.throwIfAborted()
      // oxlint-disable-next-line no-await-in-loop
      await load(src, signal)
      signal.throwIfAborted()
      return {src, status: 'loaded'}
    } catch (err) {
      if (signal.aborted) return {status: 'cancelled'}
      errors.push(err)
    }
  }
  return {error: new ImageLoadError(errors), status: 'failed'}
}

/** True when the load of the key is pending and a cancel is permitted. */
function canCancel(key: string): boolean {
  const entry = cache.get(key)
  if (!entry || entry.kept || entry.result) return false
  return (cancelCounts.get(key) ?? 0) < MAX_CANCELS
}

/** Cancels a pending load and removes its entry, unless something needs it. */
function cancelIfUnwatched(key: string): void {
  cancelTimers.delete(key)
  const entry = cache.get(key)
  if (!entry || watchers.has(key) || !canCancel(key)) return
  const count = (cancelCounts.get(key) ?? 0) + 1
  // Delete, then set, so that the key is the newest key.
  cancelCounts.delete(key)
  cancelCounts.set(key, count)
  if (cancelCounts.size > MAX_CANCEL_COUNT_KEYS) {
    const [oldest] = cancelCounts.keys()
    cancelCounts.delete(oldest)
  }
  // Remove the entry first. Then a component that waits for it starts a new
  // load when it renders again.
  cache.delete(key)
  markCancelled(entry.promise)
  entry.controller.abort()
}

/**
 * Adds a watcher to the load of the key. Returns a function that removes it.
 * When the last watcher stops, the load is cancelled after a short time.
 */
function watch(key: string): () => void {
  watchers.set(key, (watchers.get(key) ?? 0) + 1)
  // A new watcher stops the cancel timer, so each delay is a full delay.
  clearTimeout(cancelTimers.get(key))
  cancelTimers.delete(key)
  let active = true
  return function unwatch(): void {
    if (!active) return
    active = false
    const count = (watchers.get(key) ?? 1) - 1
    if (count > 0) {
      watchers.set(key, count)
      return
    }
    watchers.delete(key)
    if (!canCancel(key)) return
    cancelTimers.set(
      key,
      setTimeout(() => cancelIfUnwatched(key), CANCEL_DELAY_MS),
    )
  }
}

/**
 * Removes the oldest entries while the cache holds more than
 * `MAX_CACHE_ENTRIES`. An entry is removed only when nothing needs it any
 * more:
 *
 * - A pending load stays, because its watcher and cancel bookkeeping belongs
 *   to its entry.
 * - An entry whose settled result no render has taken goes last, because a
 *   suspended component reads the cache again when React renders it after the
 *   load. It would find no entry, start a second load, and suspend on another
 *   promise. Such an entry is removed only when the entries that a render has
 *   taken do not bring the cache back to its size.
 * - An entry with a watcher stays, because a mounted `Img` reads it.
 *
 * An entry that `useImage` keeps is removed once a render has taken its
 * result, because `kept` only has to keep a pending load from being cancelled.
 * A later read of the same Source list starts a load again and suspends on the
 * new entry, which is the trade-off for a cache of a fixed size.
 */
function trimCache(): void {
  if (cache.size <= MAX_CACHE_ENTRIES) return
  // The first pass takes only entries that a render has taken, the second one
  // the rest. A component that unmounts during its load leaves an entry that
  // settles and that no render ever takes, so the first pass alone would let
  // the cache grow without bound. The second pass costs a load again for a
  // component that is still suspended, which is the lesser of the two.
  for (const readOnly of [true, false]) {
    for (const [key, entry] of cache) {
      if (cache.size <= MAX_CACHE_ENTRIES) return
      if (!entry.result || watchers.has(key)) continue
      if (readOnly && !entry.read) continue
      cache.delete(key)
      cancelCounts.delete(key)
    }
  }
}

/**
 * Sets the fields that React reads on a settled promise. Then `use()` gives
 * the value immediately and does not suspend again.
 */
function markFulfilled<T>(promise: Promise<T>, value: T): void {
  const thenable: Promise<T> & {status?: 'fulfilled'; value?: T} = promise
  thenable.status = 'fulfilled'
  thenable.value = value
}

/**
 * Returns the cache entry for the Source list and options. If there is no
 * entry, it starts a load with `load` and adds an entry.
 */
function getEntry(
  sources: Source[],
  options: LoadOptions,
  load: Load,
): CacheEntry {
  const key = cacheKey(sources, options)
  const existing = cache.get(key)
  // A cancelled entry is removed from the cache. This check makes sure that
  // an aborted entry is never used again.
  if (existing && !existing.controller.signal.aborted) return existing

  const controller = new AbortController()

  // An empty Source list fails immediately. Nothing loads.
  if (sources.length === 0) {
    const result: LoadResult = {error: new ImageLoadError([]), status: 'failed'}
    const promise = Promise.resolve(result)
    markFulfilled(promise, result)
    const entry: CacheEntry = {
      controller,
      kept: false,
      promise,
      read: false,
      result,
    }
    cache.set(key, entry)
    trimCache()
    return entry
  }

  const entry: CacheEntry = {
    controller,
    kept: false,
    promise: loadFirst(sources, load, controller.signal).then((settled) => {
      if (settled.status !== 'cancelled') {
        entry.result = settled
        cancelCounts.delete(key)
        // The entry can be removed now, so the cache can go back to its size.
        trimCache()
        // A settled load cannot be cancelled. Its timer is not necessary.
        clearTimeout(cancelTimers.get(key))
        cancelTimers.delete(key)
      }
      markFulfilled(entry.promise, settled)
      return settled
    }),
    read: false,
    result: undefined,
  }
  cache.set(key, entry)
  trackLoad(sources, entry.promise)
  return entry
}

export {
  CANCEL_DELAY_MS,
  MAX_CACHE_ENTRIES,
  MAX_CANCEL_COUNT_KEYS,
  cacheKey,
  getEntry,
  normalizeSources,
  removeFunctionEntries,
  watch,
}
export type {
  CacheEntry,
  Settled,
  CrossOrigin,
  Load,
  LoadOptions,
  LoadResult,
  Source,
  SourceFunction,
}
