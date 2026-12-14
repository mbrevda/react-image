---
title: Draw a cross-origin image on a canvas
description: Load an image from another origin in CORS mode with useImage, and draw it on a canvas that can be read back.
---

This Guide ends with a component that draws an image from another origin on a `<canvas>`. Using React Image will help ensure that canvas isn't rendered until the image has been downloaded, decoded, and saved to the browsers cache.

It builds on [the useImage hook](/learn/use-image/) and [cross-origin images](/learn/decoding-and-the-cache/#cross-origin-images). The image server must send an `Access-Control-Allow-Origin` header.

## Steps

1. Call [`useImage`](/reference/use-image/#useImage) with `crossOrigin: 'anonymous'`.
2. In an effect, create an `Image` specifying `crossOrigin` and the same URL, and draw it on the canvas. The browser will take the image from its cache and not download it again.

## Result

```tsx collapse={1-2}
import {useEffect, useRef} from 'react'
import {useImage} from 'react-image'

export function Thumbnail({url}: {url: string}) {
  const {src} = useImage({crossOrigin: 'anonymous', srcList: url})
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.src = src
    void image.decode().then(() => {
      canvas.current?.getContext('2d')?.drawImage(image, 0, 0, 160, 120)
    })
  }, [src])

  return <canvas ref={canvas} width={160} height={120} />
}
```

`Thumbnail` suspends, so it needs a `<Suspense>` element and an error boundary around it, as in [the quick start with useImage](/start/use-image/).
