import {use} from 'react'
import {
  type CrossOrigin,
  type Load,
  type LoadResult,
  getEntry,
  normalizeSources,
} from '#src/cache.ts'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'

type LoadResultOptions = {
  srcList: string | string[]
  imgPromise: Load | undefined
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
  imgPromise,
  decode,
  crossOrigin,
}: LoadResultOptions): LoadResult {
  if (typeof window === 'undefined') throw new ServerRenderError()

  const sources = normalizeSources(srcList)
  const load = imgPromise ?? imagePromiseFactory({crossOrigin, decode})
  const entry = getEntry(sources, {crossOrigin, decode}, load)
  // Each render must call use(). If a render after the load does not call
  // it, React logs an error.
  return use(entry.promise)
}
