import type {CrossOrigin, Load} from '#src/cache.ts'
import isDevelopment from '#src/isDevelopment.ts'
import useLoadResult from '#src/useLoadResult.ts'

type UseImageResult = {
  readonly src: string
  /** @deprecated Always `false`. `useImage` suspends while the image loads. */
  readonly isLoading: false
  /** @deprecated Always `null`. `useImage` throws on a Load failure. */
  readonly error: null
}

const warned = new Set<string>()

function warnOnce(name: string, message: string): void {
  if (!isDevelopment() || warned.has(name)) return
  warned.add(name)
  console.warn(`react-image: ${message}`)
}

/**
 * Makes the result. `isLoading` and `error` are getters that are not
 * enumerable, so React DevTools and `{...result}` do not cause the warning.
 */
function makeResult(src: string): UseImageResult {
  const result = {src}
  Object.defineProperties(result, {
    error: {
      get: () => {
        warnOnce('error', '`error` is deprecated and is always `null`.')
        return null
      },
    },
    isLoading: {
      get: () => {
        warnOnce(
          'isLoading',
          '`isLoading` is deprecated and is always `false`.',
        )
        return false
      },
    },
  })
  return result as UseImageResult
}

/**
 * Loads the first Source that loads, and returns its URL. While the Source
 * list loads, the component suspends. On a Load failure, it throws an
 * `ImageLoadError`.
 */
export default function useImage({
  srcList,
  imgPromise,
  decode = true,
  crossOrigin,
}: useImageProps): UseImageResult {
  const result = useLoadResult({crossOrigin, decode, imgPromise, srcList})
  if (result.status === 'failed') throw result.error
  return makeResult(result.src)
}

export type useImageProps = {
  srcList: string | string[]
  /** @deprecated Function Sources replace this option. */
  imgPromise?: Load
  decode?: boolean
  crossOrigin?: CrossOrigin
}
