import {use} from 'react'
import {
  type CrossOrigin,
  type LoadResult,
  type Source,
  getEntry,
  normalizeSources,
} from '#src/cache.ts'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'
import {markRead} from '#src/warnUnstableSource.ts'

type LoadResultOptions = {
  srcList: Source | readonly Source[]
  decode: boolean
  crossOrigin: CrossOrigin | undefined
  /** When true, the load is never cancelled. */
  keep: boolean
}

/** The error for a load on the server. React then sends the nearest Suspense
 * fallback and renders that part again in the browser. */
class ServerRenderError extends Error {
  public override name = 'ServerRenderError'

  public constructor() {
    super('react-image: images load only in the browser')
  }
}

/**
 * Suspends until the Source list loads or fails, then returns the result.
 * It never throws a Load failure. On the server, it throws
 * `ServerRenderError` and starts no load.
 */
export default function useLoadResult({
  srcList,
  decode,
  crossOrigin,
  keep,
}: LoadResultOptions): LoadResult {
  if (typeof window === 'undefined') throw new ServerRenderError()

  const sources = normalizeSources(srcList)
  const options = {crossOrigin, decode}
  const load = imagePromiseFactory(options)

  // A cancelled load has no entry. Then the loop starts a new load. Each key
  // has a maximum number of cancels, so the loop ends.
  for (;;) {
    const entry = getEntry(sources, options, load)
    if (keep) entry.kept = true
    // Each render must call use(). If a render after the load does not call
    // it, React logs an error.
    const settled = use(entry.promise)
    if (settled.status !== 'cancelled') {
      // The cache may remove the entry now: this render took its result, so no
      // component is waiting for React to render it again.
      entry.read = true
      markRead(entry.promise)
      return settled
    }
  }
}
