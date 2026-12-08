import {useState} from 'react'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'

type CacheEntry = {
  promise: Promise<string>
  cache: 'pending' | 'resolved' | 'rejected'
  error: unknown
  src?: string
}

type UseImageResult = {
  src: string | undefined
  isLoading: boolean
  error: unknown
}

const cache = new Map<string, CacheEntry>()

function updateEntry(key: string, update: Partial<CacheEntry>): void {
  const entry = cache.get(key)
  if (entry) cache.set(key, {...entry, ...update})
}

/** Tries each Source in order and resolves with the first that loads. */
async function promiseFind(
  sources: string[],
  load: (src: string) => Promise<void>,
): Promise<string> {
  let lastError: unknown = new Error('No Source to load')
  for (const src of sources) {
    try {
      // The Sources must load one at a time, in order.
      // oxlint-disable-next-line no-await-in-loop
      await load(src)
      return src
    } catch (err) {
      lastError = err
    }
  }
  throw lastError
}

export default function useImage({
  srcList,
  imgPromise = imagePromiseFactory({decode: true}),
  useSuspense = true,
}: useImageProps): UseImageResult {
  const [, setIsSettled] = useState<string | false>(false)
  const sourceList = (Array.isArray(srcList) ? srcList : [srcList]).filter(
    Boolean,
  )
  const sourceKey = sourceList.join('')

  let entry = cache.get(sourceKey)
  if (!entry) {
    // Create a promise that tries each Source until one loads.
    entry = {
      cache: 'pending',
      error: null,
      promise: promiseFind(sourceList, imgPromise),
    }
    cache.set(sourceKey, entry)
  }

  if (entry.cache === 'resolved') {
    return {error: null, isLoading: false, src: entry.src}
  }

  if (entry.cache === 'rejected') {
    if (useSuspense) throw entry.error
    return {error: entry.error, isLoading: false, src: undefined}
  }

  // When the promise settles, update the cache. Without Suspense, also
  // update the state to cause a new render.
  const settle = (): void => {
    if (!useSuspense) setIsSettled(sourceKey)
  }
  entry.promise
    .then((src) => {
      updateEntry(sourceKey, {cache: 'resolved', src})
      settle()
    })
    .catch((err: unknown) => {
      updateEntry(sourceKey, {cache: 'rejected', error: err})
      settle()
    })

  if (useSuspense) throw entry.promise
  return {error: null, isLoading: true, src: undefined}
}

export type useImageProps = {
  srcList: string | string[]
  imgPromise?: (src: string) => Promise<void>
  useSuspense?: boolean
}
