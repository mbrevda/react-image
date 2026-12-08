import ImageLoadError from '#src/imageLoadError.ts'
import {trackLoad} from '#src/warnUnstableSource.ts'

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

/** A cache entry. `result` is undefined while the load is pending. */
type CacheEntry = {
  promise: Promise<LoadResult>
  result: LoadResult | undefined
  /** Aborts the signal that the function Sources get. */
  controller: AbortController
}

/** Loads one URL. It rejects when the URL does not load. */
type Load = (url: string) => Promise<void>

const cache = new Map<string, CacheEntry>()

// Each function Source gets a number. The cache key uses the number, so the
// identity of the function is part of the key.
const functionIds = new WeakMap<SourceFunction, number>()
let nextFunctionId = 0

/** Removes each entry whose key has the function Source with this number. */
function removeFunctionEntries(id: number): void {
  for (const key of cache.keys()) {
    const [ids] = JSON.parse(key) as [unknown[]]
    if (ids.includes(id)) cache.delete(key)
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

/** Tries each Source in order. Resolves with the first Source that loads. */
async function loadFirst(
  sources: Source[],
  load: Load,
  signal: AbortSignal,
): Promise<LoadResult> {
  const errors: unknown[] = []
  for (const source of sources) {
    try {
      // The Sources must load one at a time, in order.
      // oxlint-disable-next-line no-await-in-loop
      const src = await resolveUrl(source, signal)
      // oxlint-disable-next-line no-await-in-loop
      await load(src)
      return {src, status: 'loaded'}
    } catch (err) {
      errors.push(err)
    }
  }
  return {error: new ImageLoadError(errors), status: 'failed'}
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
  if (existing) return existing

  const controller = new AbortController()

  // An empty Source list fails immediately. Nothing loads.
  if (sources.length === 0) {
    const result: LoadResult = {error: new ImageLoadError([]), status: 'failed'}
    const promise = Promise.resolve(result)
    markFulfilled(promise, result)
    const entry: CacheEntry = {controller, promise, result}
    cache.set(key, entry)
    return entry
  }

  const entry: CacheEntry = {
    controller,
    promise: loadFirst(sources, load, controller.signal).then((result) => {
      entry.result = result
      markFulfilled(entry.promise, result)
      return result
    }),
    result: undefined,
  }
  cache.set(key, entry)
  trackLoad(sources, entry.promise)
  return entry
}

export {cacheKey, getEntry, normalizeSources, removeFunctionEntries}
export type {
  CacheEntry,
  CrossOrigin,
  Load,
  LoadOptions,
  LoadResult,
  Source,
  SourceFunction,
}
