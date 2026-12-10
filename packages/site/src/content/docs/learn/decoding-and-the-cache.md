---
title: Decoding and the cache
description: How React Image decodes an image before it shows it, and how components share one load.
sidebar:
  order: 6
---

Each load downloads and decodes an image once, and the result is kept for every component that asks for the same image with the same options.

## Decoding

The browser fires `load` when an image has downloaded, but a large image still has to be decoded before it can paint. An image that paints before it is decoded can flash or appear in parts.

By default, the library calls [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) after the download and shows the image only when decoding is complete. `decode={false}` on [`Img`](/reference/img/#Img), or `decode: false` in [`useImage`](/reference/use-image/#useImage), shows the image as soon as it has downloaded. A vector image such as an SVG file gains little from decoding.

## The cache

The same avatar can appear in a header, a comment list, and a profile card. Three separate loads would show three Loaders and finish at three different times.

The library keeps the result of each load in a cache until the page reloads. The cache key is the [Source list](/learn/sources/#source-lists) with the `decode` and `crossOrigin` options, so every [`Img`](/reference/img/#Img) and [`useImage`](/reference/use-image/#useImage) call with the same key shares one load and one result.

```tsx collapse={1-1}
import {Img} from 'react-image'

// One load, shared by both elements.
export const header = <Img src='/avatar.jpg' alt='' />
export const card = <Img src='/avatar.jpg' alt='' />

// A different cache key, so a second load.
export const raw = <Img src='/avatar.jpg' alt='' decode={false} />
```

A [Load failure](/learn/sources/#load-failures) is cached too, so a Source list that failed is not requested again on each render, only after the page reloads.

## Cross-origin images

A `<canvas>` that draws an image from a different origin cannot be read back unless the image was downloaded in CORS mode, and the image server must allow it with CORS headers.

The `crossOrigin` option sets the CORS mode of the load and is part of the cache key. [`Img`](/reference/img/#Img) passes the same value to its `<img>` element, so the browser downloads the image once. With [`useImage`](/reference/use-image/#useImage), the `<img>` element that shows the result needs the same `crossOrigin` value to reuse the download.

`crossOrigin=''` is the same mode as `'anonymous'`, and the two share a cache entry. `'use-credentials'` also sends cookies with the request.
