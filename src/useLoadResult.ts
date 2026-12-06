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
}: LoadResultOptions): LoadResult {
  if (typeof window === 'undefined') throw new ServerRenderError()

  const sources = normalizeSources(srcList)
  const load = imagePromiseFactory({crossOrigin, decode})
  const entry = getEntry(sources, {crossOrigin, decode}, load)
  // Each render must call use(). If a render after the load does not call
  // it, React logs an error.
  const result = use(entry.promise)
  markRead(entry.promise)
  return result
}
