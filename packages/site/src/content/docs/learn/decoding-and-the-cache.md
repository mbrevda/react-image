---
title: Decoding and the cache
description: How React Image decodes an image before it shows it, and how components share one load.
sidebar:
  order: 5
---

Each image is downloaded and decoded only once, and the result is cached for any component that asks for it.

## Decoding

After a browser downloads an image, the image needs to be decoded before it can be painted. An image that is painted before decoding has completed can flash or appear in parts.

By default, the library waits for decoding by awaiting [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) after the download and shows the image only when decoding is complete. `decode={false}` on [`Img`](/reference/img/#Img), or `decode: false` in [`useImage`](/reference/use-image/#useImage), makes the image available sooner. A vector image such as an SVG file gains little from decoding.

## Caching

Often, the same avatar can appear in a header, a comment list, and a profile card. Three separate loads would show three Loaders and finish at three different times.

The library keeps the result of each load in a cache, which is cleared when the page reloads. The cache key is the whole [Source list](/learn/sources/#source-lists), in order, plus the `decode` and `crossOrigin` options, so every [`Img`](/reference/img/#Img) and [`useImage`](/reference/use-image/#useImage) call with the same key shares a single load and decode.

```tsx collapse={1-1}
import {Img} from 'react-image'

// One load, shared by both elements.
export const header = <Img src='/avatar.jpg' alt='' />
export const card = <Img src='/avatar.jpg' alt='' />

// Different cache keys, so a second and a third load.
export const raw = <Img src='/avatar.jpg' alt='' decode={false} />
export const list = <Img src={['/avatar.avif', '/avatar.jpg']} alt='' />
```

A Source list that contains `/avatar.jpg` is a different key from `/avatar.jpg` alone, because the list can resolve to a different image. The browser HTTP cache still usually answers the second request for the same URL, but the library decodes the image again.

A [Load failure](/learn/sources/#load-failures) is cached too, so a Source list that failed is not requested again on each render, until the page reloads. A new URL is a new key, so a query parameter such as `?retry=1` loads the image again.

## Cross-origin images

A `<canvas>` that draws an image from a different origin cannot be read back unless the image was downloaded in CORS mode, and the image server allows it with CORS headers.

The `crossOrigin` option sets the [CORS mode](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/crossorigin) of the load and is part of the cache key. [`Img`](/reference/img/#Img) passes the same value to its `<img>` element, so the browser downloads the image once. With [`useImage`](/reference/use-image/#useImage), the `<img>` element that shows the result needs the same `crossOrigin` value to reuse the download.

`crossOrigin=''` is the same mode as `'anonymous'`, and the two share a cache entry. `'use-credentials'` also sends cookies with the request.
