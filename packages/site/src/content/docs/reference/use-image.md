---
title: useImage
description: The useImage hook, its options and its result.
sidebar:
  order: 2
---

```tsx
import {useImage} from 'react-image'

const {src} = useImage({srcList})
```

`useImage` loads the first Source that loads, and returns its URL.

- During the load, the component suspends. Put a `<Suspense>` element above the component.
- When no Source loads, the hook throws an [`ImageLoadError`](/reference/image-load-error/). Put an error boundary above the component.

## Options

| Option        | Type                                     | Default    | Description                                                                          |
| ------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| `srcList`     | `Source \| readonly Source[]`            | (required) | A Source, or a list of Sources to try in order.                                      |
| `decode`      | `boolean`                                | `true`     | Decodes the image before the hook returns.                                           |
| `crossOrigin` | `'' \| 'anonymous' \| 'use-credentials'` | (none)     | Loads the image with this CORS setting. Give the same value to your `<img>` element. |

## Result

| Property    | Type     | Description                       |
| ----------- | -------- | --------------------------------- |
| `src`       | `string` | The URL that loaded.              |
| `isLoading` | `false`  | Deprecated. It is always `false`. |
| `error`     | `null`   | Deprecated. It is always `null`.  |

In development, the first read of `isLoading` or `error` writes a warning.

## Example

```tsx
import {Suspense} from 'react'
import {useImage} from 'react-image'

function Photo() {
  const {src} = useImage({srcList: ['/photo.avif', '/photo.jpg']})
  return <img src={src} alt='Photo' />
}

function Page() {
  return (
    <Suspense fallback={<span>Loading…</span>}>
      <Photo />
    </Suspense>
  )
}
```

To show a set of images at the same time, refer to [Image groups](/guides/image-groups/).
