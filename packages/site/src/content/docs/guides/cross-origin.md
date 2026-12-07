---
title: Images from a different origin
description: Use crossOrigin with images from a different origin.
sidebar:
  order: 7
---

Use `crossOrigin` when you must have the image data, for example to draw the image on a `<canvas>`. The server of the image must send CORS headers.

```tsx
<Img
  src='https://images.example.com/photo.jpg'
  alt=''
  crossOrigin='anonymous'
/>
```

The library loads the image with the same `crossOrigin` value as the `<img>` element. Thus, the browser downloads the image one time.

`crossOrigin=""` is the same as `crossOrigin="anonymous"`. The two values use the same cache entry.

Use `crossOrigin="use-credentials"` to send cookies with the request.
