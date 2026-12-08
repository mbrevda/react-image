import ImageLoadError from '#src/imageLoadError.ts'

type CrossOrigin = '' | 'anonymous' | 'use-credentials'

type LoadOptions = {decode: boolean; crossOrigin: CrossOrigin | undefined}

/** The result of a load. The promise of an entry never rejects. */
type LoadResult =
  | {status: 'loaded'; src: string}
  | {status: 'failed'; error: ImageLoadError}

/** A cache entry. `result` is undefined while the load is pending. */
type CacheEntry = {promise: Promise<LoadResult>; result: LoadResult | undefined}

/** Loads one Source. It rejects when the Source does not load. */
type Load = (src: string) => Promise<void>

const cache = new Map<string, CacheEntry>()

/** Makes a Source list from `src`, and removes empty Sources. */
function normalizeSources(
  src: string | readonly string[] | null | undefined,
): string[] {
  const list: readonly unknown[] = Array.isArray(src) ? src : [src]
  return list.filter(
    (source): source is string => typeof source === 'string' && source !== '',
  )
}

/**
 * Makes the cache key. The key includes the options that change the load.
 * `crossOrigin=""` is the same as `"anonymous"`.
 */
function cacheKey(sources: string[], options: LoadOptions): string {
  const crossOrigin =
    options.crossOrigin === '' ? 'anonymous' : (options.crossOrigin ?? null)
  return JSON.stringify([sources, options.decode, crossOrigin])
}

/** Tries each Source in order. Resolves with the first Source that loads. */
async function loadFirst(sources: string[], load: Load): Promise<LoadResult> {
  const errors: unknown[] = []
  for (const src of sources) {
    try {
      // The Sources must load one at a time, in order.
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
  sources: string[],
  options: LoadOptions,
  load: Load,
): CacheEntry {
  const key = cacheKey(sources, options)
  const existing = cache.get(key)
  if (existing) return existing

  // An empty Source list fails immediately. Nothing loads.
  if (sources.length === 0) {
    const result: LoadResult = {error: new ImageLoadError([]), status: 'failed'}
    const promise = Promise.resolve(result)
    markFulfilled(promise, result)
    const entry: CacheEntry = {promise, result}
    cache.set(key, entry)
    return entry
  }

  const entry: CacheEntry = {
    promise: loadFirst(sources, load).then((result) => {
      entry.result = result
      markFulfilled(entry.promise, result)
      return result
    }),
    result: undefined,
  }
  cache.set(key, entry)
  return entry
}

export {cacheKey, getEntry, normalizeSources}
export type {CacheEntry, CrossOrigin, Load, LoadOptions, LoadResult}
