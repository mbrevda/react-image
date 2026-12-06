import {useState} from 'react'
import {
  type CrossOrigin,
  type Load,
  cacheKey,
  getEntry,
  normalizeSources,
} from '#src/cache.ts'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'

type UseImageResult = {
  src: string | undefined
  isLoading: boolean
  error: unknown
}

/** The error that `useImage` throws on the server. React then sends the
 * nearest Suspense fallback and renders that part again in the browser. */
class ServerRenderError extends Error {
  public override name = 'ServerRenderError'

  public constructor() {
    super('react-image: images load only in the browser')
  }
}

const isServer = (): boolean => typeof window === 'undefined'

export default function useImage({
  srcList,
  imgPromise,
  decode = true,
  crossOrigin,
  useSuspense = true,
}: useImageProps): UseImageResult {
  const [, setIsSettled] = useState<string | false>(false)

  // The server never loads images.
  if (isServer()) {
    if (useSuspense) throw new ServerRenderError()
    return {error: null, isLoading: true, src: undefined}
  }

  const sources = normalizeSources(srcList)
  const load: Load = imgPromise ?? imagePromiseFactory({crossOrigin, decode})
  const entry = getEntry(sources, {crossOrigin, decode}, load)
  const {result} = entry

  if (result?.status === 'loaded') {
    return {error: null, isLoading: false, src: result.src}
  }

  if (result?.status === 'failed') {
    if (useSuspense) throw result.error
    return {error: result.error, isLoading: false, src: undefined}
  }

  if (useSuspense) throw entry.promise

  // Without Suspense, update the state to cause a new render when the load
  // settles. The next pull request removes this mode.
  entry.promise
    .then(() => setIsSettled(cacheKey(sources, {crossOrigin, decode})))
    .catch(() => undefined)
  return {error: null, isLoading: true, src: undefined}
}

export type useImageProps = {
  srcList: string | string[]
  /** @deprecated Function Sources replace this option. */
  imgPromise?: (src: string) => Promise<void>
  decode?: boolean
  crossOrigin?: CrossOrigin
  useSuspense?: boolean
}
