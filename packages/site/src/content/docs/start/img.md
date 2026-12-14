---
title: Quick start with Img
description: Install react-image and render an image from a Source list, with a Loader and an Unloader.
sidebar:
  label: Img
  order: 1
---

This quick start ends with an [`Img`](/reference/img/#Img) element that loads a large photo, falls back to a small one, and shows a placeholder while it loads and when both URLs fail.

## Install

```sh
npm install react-image
```

The package needs React 19 or later, and is available as an ES module only.

## Render an image

1. Import [`Img`](/reference/img/#Img).
2. Pass a [Source list](/learn/sources/#source-lists) in `src`, a [Loader](/learn/img/#the-loader) in `loader` and an [Unloader](/learn/img/#the-unloader) in `unloader`.

- [Source list](/learn/sources/#source-lists) list of images that will be  one after the other, in order, until one loads.
- [Loader](/learn/img/#the-loader) component rendered while an image is being loaded.
- [Unloader](/learn/img/#the-unloader) component rendered if Source List was exhausted without successfully loading an image.

```tsx
import {Img} from 'react-image'

export function Profile() {
  return (
    <Img
      src={['/photos/large.jpg', '/photos/small.jpg']}
      alt='Profile photo'
      loader={<span>Loading…</span>}
      unloader={<span>No photo</span>}
    />
  )
}
```

While react image suspends until an image is loaded, no `<Suspense>` element is needed when using the [`Img`](/reference/img/#Img) component because it has [its own Suspense boundary](/learn/img/#its-own-suspense-boundary).
