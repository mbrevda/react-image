import {
  type DetailedHTMLProps,
  type ForwardRefExoticComponent,
  type ForwardedRef,
  type ImgHTMLAttributes,
  type JSX,
  type ReactNode,
  type Ref,
  type RefAttributes,
  Suspense,
  forwardRef,
} from 'react'
import type {useImageProps} from '#src/useImage.ts'
import useIsClient from '#src/useIsClient.ts'
import useLoadResult from '#src/useLoadResult.ts'

const passthroughContainer = (x: ReactNode): JSX.Element => <>{x}</>

type ImgContentProps = Required<
  Pick<
    ImgProps,
    'container' | 'decode' | 'unloader' | 'unloaderContainer' | 'useSuspense'
  >
> &
  Pick<ImgProps, 'crossorigin' | 'imgPromise' | 'src'> & {
    imgProps: ImgHTMLAttributes<HTMLImageElement>
    ref: Ref<HTMLImageElement>
  }

/** Suspends while the Source list loads, then shows the image or the
 * Unloader. */
function ImgContent({
  src: srcList,
  imgPromise,
  decode,
  crossorigin,
  container,
  unloader,
  unloaderContainer,
  useSuspense,
  imgProps,
  ref,
}: ImgContentProps): JSX.Element {
  const result = useLoadResult({
    crossOrigin: crossorigin,
    decode,
    imgPromise,
    srcList,
  })

  // Show the image when it is loaded.
  if (result.status === 'loaded') {
    return container(<img src={result.src} {...imgProps} ref={ref} />)
  }

  // With `useSuspense`, a Load failure goes to the error boundary.
  if (useSuspense) throw result.error

  // Show the Unloader when no Source loads.
  return unloaderContainer(unloader)
}

function Img(
  {
    decode = true,
    src,
    loader = null,
    unloader = null,
    container = passthroughContainer,
    loaderContainer = passthroughContainer,
    unloaderContainer = passthroughContainer,
    imgPromise,
    crossorigin,
    useSuspense = false,
    ...imgProps // Img gives all other props to the <img> element.
  }: ImgProps,
  ref: ForwardedRef<HTMLImageElement>,
): JSX.Element | null {
  const isClient = useIsClient()

  // The server and the first browser render show the Loader. Nothing loads.
  // With `useSuspense`, the content throws on the server, and the Suspense
  // boundary of the app shows its fallback.
  if (!isClient && !useSuspense) return loaderContainer(loader)

  const content = (
    <ImgContent
      container={container}
      crossorigin={crossorigin}
      decode={decode}
      imgPromise={imgPromise}
      imgProps={imgProps}
      ref={ref}
      src={src}
      unloader={unloader}
      unloaderContainer={unloaderContainer}
      useSuspense={useSuspense}
    />
  )

  // With `useSuspense`, the Suspense boundary of the caller shows a fallback.
  if (useSuspense) return content

  // Show the Loader while a Source is loading.
  return <Suspense fallback={loaderContainer(loader)}>{content}</Suspense>
}

const ForwardedImg: ForwardRefExoticComponent<
  ImgProps & RefAttributes<HTMLImageElement>
> = forwardRef<HTMLImageElement, ImgProps>(Img)

export default ForwardedImg

export type ImgProps = Omit<
  DetailedHTMLProps<ImgHTMLAttributes<HTMLImageElement>, HTMLImageElement>,
  'src'
> &
  Omit<useImageProps, 'srcList' | 'crossOrigin'> & {
    src: useImageProps['srcList'] // The same type, with a different name.
    loader?: JSX.Element | null
    unloader?: JSX.Element | null
    decode?: boolean
    crossorigin?: ImgHTMLAttributes<HTMLImageElement>['crossOrigin']
    container?: (children: ReactNode) => JSX.Element
    loaderContainer?: (children: ReactNode) => JSX.Element
    unloaderContainer?: (children: ReactNode) => JSX.Element
    useSuspense?: boolean
  }
