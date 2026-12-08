export type ImagePromiseFactoryOptions = {
  decode?: boolean
  crossOrigin?: '' | 'anonymous' | 'use-credentials'
}

/** Returns a function that loads one image URL with the `Image()` API. */
export default function imagePromiseFactory({
  decode = true,
  crossOrigin,
}: ImagePromiseFactoryOptions): (
  src: string,
  signal: AbortSignal,
) => Promise<void> {
  return async (src: string, signal: AbortSignal): Promise<void> => {
    signal.throwIfAborted()
    const img = new Image()
    // `setAttribute` accepts "", which means "anonymous". A caller without
    // types can give `null` or `false`. These do not turn on CORS.
    if (typeof crossOrigin === 'string') {
      img.setAttribute('crossorigin', crossOrigin)
    }
    const events = new AbortController()
    // oxlint-disable-next-line promise/avoid-new -- wraps the Image events
    await new Promise<void>((resolve, reject) => {
      const options = {signal: events.signal}
      img.addEventListener('load', () => resolve(), options)
      img.addEventListener('error', reject, options)
      // A cancel removes the event handlers, then stops the download.
      signal.addEventListener(
        'abort',
        () => {
          events.abort()
          img.removeAttribute('src')
          reject(signal.reason)
        },
        options,
      )
      img.src = src
    }).finally(() => events.abort())
    // Some test environments, for example jsdom, have no `decode()`.
    if (decode && img.decode) {
      signal.throwIfAborted()
      await img.decode()
    }
  }
}
