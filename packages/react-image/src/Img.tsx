import {
  type ComponentPropsWithRef,
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'
import {type Source, cacheKey, normalizeSources, watch} from '#src/cache.ts'
import isDevelopment from '#src/isDevelopment.ts'
import useIsClient from '#src/useIsClient.ts'
import useLoadResult from '#src/useLoadResult.ts'
import {type CommitHistory, checkCommit} from '#src/warnUnstableSource.ts'

const passthroughContainer = (children: ReactNode): ReactNode => children

type ImgProps = Omit<ComponentPropsWithRef<'img'>, 'src'> & {
  /** A Source, or a list of Sources to try in order. */
  src: Source | readonly Source[]
  /** Shows while the Sources load. */
  loader?: ReactNode
  /** Shows when no Source loads. */
  unloader?: ReactNode
  /** Decodes the image before it shows. The default is `true`. */
  decode?: boolean
  /** Wraps the loaded `<img>`. */
  container?: (children: ReactNode) => ReactNode
}

type ImgContentProps = Required<
  Pick<ImgProps, 'container' | 'decode' | 'src' | 'unloader'>
> & {
  imgProps: Omit<
    ImgProps,
    'container' | 'decode' | 'loader' | 'src' | 'unloader'
  >
}

/** Suspends while the Sources load. Then it shows the image or the
 * Unloader. */
function ImgContent({
  src: srcList,
  decode,
  container,
  unloader,
  imgProps,
}: ImgContentProps): ReactNode {
  const {crossOrigin} = imgProps
  const result = useLoadResult({crossOrigin, decode, keep: false, srcList})

  // A Load failure is an expected result. Show the Unloader.
  if (result.status === 'failed') return unloader

  return container(<img {...imgProps} src={result.src} />)
}

/**
 * Shows an image from the first Source that loads. It shows the Loader while
 * the Sources load, and the Unloader when no Source loads.
 */
export default function Img({
  src,
  loader = null,
  unloader = null,
  decode = true,
  container = passthroughContainer,
  ...imgProps // Img gives all other props, and `ref`, to the <img> element.
}: ImgProps): ReactNode {
  const isClient = useIsClient()
  const sources = normalizeSources(src)

  // In development, warn when each commit has a new function Source.
  const history = useRef<CommitHistory>({changedAt: 0, count: 0, sources: []})
  useEffect(() => {
    if (isDevelopment()) checkCommit(history.current, sources)
  })

  const key = cacheKey(sources, {crossOrigin: imgProps.crossOrigin, decode})

  // While this component is mounted, it needs the load. After it unmounts,
  // a pending load is cancelled, unless another component needs it.
  // A layout effect runs in the commit, before a cancel timer can run.
  useLayoutEffect(() => (isClient ? watch(key) : undefined), [isClient, key])

  // The server and the first browser render show the Loader. Nothing loads.
  if (!isClient) return loader

  // The boundary key changes with the Source list. Thus, when `src` changes,
  // the Loader shows, also in a transition.
  return (
    <Suspense key={key} fallback={loader}>
      <ImgContent
        container={container}
        decode={decode}
        imgProps={imgProps}
        src={src}
        unloader={unloader}
      />
    </Suspense>
  )
}

export type {ImgProps}
