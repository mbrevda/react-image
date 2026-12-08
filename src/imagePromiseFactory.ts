export type ImagePromiseFactoryOptions = {
  decode?: boolean
  crossOrigin?: '' | 'anonymous' | 'use-credentials'
}

/** Returns a function that loads one image URL with the `Image()` API. */
export default function imagePromiseFactory({
  decode = true,
  crossOrigin,
}: ImagePromiseFactoryOptions): (src: string) => Promise<void> {
  return async (src: string): Promise<void> => {
    const img = new Image()
    // `setAttribute` accepts "", which means "anonymous". A caller without
    // types can give `null` or `false`. These do not turn on CORS.
    if (typeof crossOrigin === 'string') {
      img.setAttribute('crossorigin', crossOrigin)
    }
    // oxlint-disable-next-line promise/avoid-new -- wraps the Image events
    await new Promise<void>((resolve, reject) => {
      img.addEventListener('load', () => resolve())
      img.addEventListener('error', reject)
      img.src = src
    })
    // Some test environments, for example jsdom, have no `decode()`.
    if (decode && img.decode) await img.decode()
  }
}
