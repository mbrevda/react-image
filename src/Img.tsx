import {
  type DetailedHTMLProps,
  type ForwardRefExoticComponent,
  type ForwardedRef,
  type ImgHTMLAttributes,
  type JSX,
  type ReactNode,
  type RefAttributes,
  forwardRef,
} from 'react'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'
import useImage, {type useImageProps} from '#src/useImage.ts'

const passthroughContainer = (x: ReactNode): JSX.Element => <>{x}</>

function Img(
  {
    decode = true,
    src: srcList,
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
  const load =
    imgPromise ?? imagePromiseFactory({crossOrigin: crossorigin, decode})
  const {src, isLoading} = useImage({imgPromise: load, srcList, useSuspense})

  // Show the image when it is loaded.
  if (src) return container(<img src={src} {...imgProps} ref={ref} />)

  // Show the Loader while a Source is loading.
  if (!useSuspense && isLoading) return loaderContainer(loader)

  // Show the Unloader when no Source loads.
  if (!useSuspense && unloader) return unloaderContainer(unloader)

  return null
}

const ForwardedImg: ForwardRefExoticComponent<
  ImgProps & RefAttributes<HTMLImageElement>
> = forwardRef<HTMLImageElement, ImgProps>(Img)

export default ForwardedImg

export type ImgProps = Omit<
  DetailedHTMLProps<ImgHTMLAttributes<HTMLImageElement>, HTMLImageElement>,
  'src'
> &
  Omit<useImageProps, 'srcList'> & {
    src: useImageProps['srcList'] // The same type, with a different name.
    loader?: JSX.Element | null
    unloader?: JSX.Element | null
    decode?: boolean
    crossorigin?: ImgHTMLAttributes<HTMLImageElement>['crossOrigin']
    container?: (children: ReactNode) => JSX.Element
    loaderContainer?: (children: ReactNode) => JSX.Element
    unloaderContainer?: (children: ReactNode) => JSX.Element
  }
