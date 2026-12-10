---
title: useImage
description: The useImage hook, its options, and its result.
---

## `useImage`

```tsx collapse={1-2,10-16}
import {useImage as actual, type useImageProps} from 'react-image'

declare function useImage(options: useImageProps): {
  readonly src: string
  readonly isLoading: false
  readonly error: null
}

// The check below fails when this signature drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<typeof useImage, typeof actual>
```

Returns the URL of the first Source in `srcList` that loads, as `src`. The calling component [suspends](/learn/use-image/#suspending-while-the-image-loads) while the Source list loads, and the hook [throws](/learn/use-image/#throwing-on-a-load-failure) an [`ImageLoadError`](/reference/image-load-error/#ImageLoadError) on a Load failure. On the server, the hook throws an error with the message `react-image: images load only in the browser`, so React renders the nearest Suspense fallback and [renders that part again in the browser](/learn/server-rendering/#useimage-on-the-server).

`isLoading` and `error` remain from version 4 and are deprecated. `isLoading` is always `false` and `error` is always `null`, and the first read of each logs a warning in development.

## `useImageProps`

```tsx collapse={1-2,10-16}
import type {Source, useImageProps as actual} from 'react-image'

type useImageProps = {
  srcList: Source | readonly Source[]
  decode?: boolean
  crossOrigin?: '' | 'anonymous' | 'use-credentials'
}

// The check below fails when this type drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<useImageProps, actual>
```

| Option        | Default     | Description                                                                                               |
| ------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `srcList`     | (required)  | A [Source or a Source list](/learn/sources/), tried in order                                              |
| `decode`      | `true`      | Whether the image is [decoded](/learn/decoding-and-the-cache/#decoding) before the hook returns           |
| `crossOrigin` | `undefined` | The [CORS mode](/learn/decoding-and-the-cache/#cross-origin-images) of the load, as on an `<img>` element |
