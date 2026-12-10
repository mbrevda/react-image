---
title: Quick start with Img
description: Install react-image and render an image from a Source list, with a Loader and an Unloader.
sidebar:
  label: Img
  order: 1
---

This quick start ends with an [`Img`](/reference/img/#Img) element that loads a large photo, falls back to a small one, and shows text while it loads and when both URLs fail.

## Install

```sh
npm install react-image
```

The package needs React 19 or later, and it is published as an ES module only.

## Render an image

1. Import [`Img`](/reference/img/#Img).
2. Pass a [Source list](/learn/sources/#source-lists) in `src`, a [Loader](/learn/img/#the-loader) in `loader` and an [Unloader](/learn/img/#the-unloader) in `unloader`.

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

No `<Suspense>` element is needed, because [`Img`](/reference/img/#Img) has [its own Suspense boundary](/learn/img/#its-own-suspense-boundary).
