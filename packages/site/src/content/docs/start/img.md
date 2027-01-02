---
title: Quick start with Img
description: Install react-image and render an image from a Source list, with a Loader and an Unloader.
seo:
  title: React image component with a fallback and loading state
sidebar:
  label: Img
  order: 1
---

This quick start ends with an [`Img`](/reference/img#Img) element that loads a large photo, falls back to a small one, and shows a placeholder while it loads and when both URLs fail.

## Install

```sh
npm install react-image
```

The package needs React 19 or later, and is available only as an ES module.

## Render an image

1. Import [`Img`](/reference/img#Img).
2. Pass these props:
   - `src`: a [Source list](/learn/sources#source-lists), the URLs to try one after the other, in order, until one loads
   - `loader`: a [Loader](/learn/img#the-loader), the element that shows while the image loads
   - `unloader`: an [Unloader](/learn/img#the-unloader), the element that shows when no URL in the Source list loads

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

React Image suspends until an image has loaded, but [`Img`](/reference/img#Img) needs no `<Suspense>` element around it, because it has [its own Suspense boundary](/learn/img#its-own-suspense-boundary).
