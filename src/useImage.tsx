import {useState} from 'react'
import imagePromiseFactory from './imagePromiseFactory'

export type useImageProps = {
  srcList: string | string[]
  imgPromise?: (src: string) => Promise<void>
  useSuspense?: boolean
}

type CacheEntry = {
  promise: Promise<string>
  cache: 'pending' | 'resolved' | 'rejected'
  error: unknown
  src?: string
}

const removeBlankArrayElements = (a: string[]) => a.filter((x) => x)
const stringToArray = (x: string | string[]) => (Array.isArray(x) ? x : [x])
const cache: Record<string, CacheEntry> = {}

// sequential map.find for promises
const promiseFind = (
  arr: string[],
  promiseFactory: (src: string) => Promise<void>,
): Promise<string> => {
  let done = false
  return new Promise((resolve, reject) => {
    const queueNext = (src: string | undefined) => {
      return promiseFactory(src as string).then(() => {
        done = true
        resolve(src as string)
      })
    }

    arr
      .reduce<Promise<void>>((p, src) => {
        // ensure we aren't done before enqueuing the next source
        return p.catch(() => {
          if (!done) return queueNext(src)
        })
      }, queueNext(arr.shift()))
      .catch(reject)
  })
}

export default function useImage({
  srcList,
  imgPromise = imagePromiseFactory({decode: true}),
  useSuspense = true,
}: useImageProps): {src: string | undefined; isLoading: boolean; error: any} {
  const [, setIsSettled] = useState<string | false>(false)
  const sourceList = removeBlankArrayElements(stringToArray(srcList))
  const sourceKey = sourceList.join('')

  if (!cache[sourceKey]) {
    // create promise to loop through sources and try to load one
    cache[sourceKey] = {
      promise: promiseFind(sourceList, imgPromise),
      cache: 'pending',
      error: null,
    }
  }

  // when promise resolves/reject, update cache & state
  if (cache[sourceKey].cache === 'resolved') {
    return {src: cache[sourceKey].src, isLoading: false, error: null}
  }

  if (cache[sourceKey].cache === 'rejected') {
    if (useSuspense) throw cache[sourceKey].error
    return {isLoading: false, error: cache[sourceKey].error, src: undefined}
  }

  cache[sourceKey].promise
    // if a source was found, update cache
    // when not using suspense, update state to force a rerender
    .then((src) => {
      cache[sourceKey] = {...cache[sourceKey], cache: 'resolved', src}
      if (!useSuspense) setIsSettled(sourceKey)
    })

    // if no source was found, or if another error occurred, update cache
    // when not using suspense, update state to force a rerender
    .catch((error) => {
      cache[sourceKey] = {...cache[sourceKey], cache: 'rejected', error}
      if (!useSuspense) setIsSettled(sourceKey)
    })

  // cache[sourceKey].cache === 'pending')
  if (useSuspense) throw cache[sourceKey].promise
  return {isLoading: true, src: undefined, error: null}
}
