---
title: Img
description: The Img component and its props.
---

## `Img`

```tsx collapse={1-3,6-12}
import type {ReactNode} from 'react'
import {Img as actual, type ImgProps} from 'react-image'

declare function Img(props: ImgProps): ReactNode

// The check below fails when this signature drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<typeof Img, typeof actual>
```

Renders an `<img>` element for the first Source in `src` that loads. The [Loader](/learn/img/#the-loader) shows while the Source list loads, and the [Unloader](/learn/img/#the-unloader) shows on a [Load failure](/learn/sources/#load-failures). `Img` has [its own Suspense boundary](/learn/img/#its-own-suspense-boundary) and renders the Loader on the server.

## `ImgProps`

```tsx collapse={1-3,12-18}
import type {ComponentPropsWithRef, ReactNode} from 'react'
import type {ImgProps as actual, Source} from 'react-image'

type ImgProps = Omit<ComponentPropsWithRef<'img'>, 'src'> & {
  src: Source | readonly Source[]
  loader?: ReactNode
  unloader?: ReactNode
  decode?: boolean
  container?: (children: ReactNode) => ReactNode
}

// The check below fails when this type drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<ImgProps, actual>
```

Every prop of the `<img>` element except `src` is passed to it, `ref` and `crossOrigin` included.

| Prop        | Default    | Description                                                                                            |
| ----------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| `src`       | (required) | A [Source or a Source list](/learn/sources/), tried in order                                           |
| `loader`    | `null`     | The [Loader](/learn/img/#the-loader), rendered while the Source list loads                             |
| `unloader`  | `null`     | The [Unloader](/learn/img/#the-unloader), rendered on a Load failure                                   |
| `decode`    | `true`     | Whether the image is [decoded](/learn/decoding-and-the-cache/#decoding) before it shows                |
| `container` | (none)     | A function that [wraps](/learn/img/#wrapping-the-image) the loaded `<img>` element, and not the Loader |
