---
title: Quick start with useImage
description: Install react-image and render an image element with the URL from the useImage hook.
seo:
  title: 'useImage: a React hook that loads images with Suspense'
sidebar:
  label: useImage
  order: 2
---

This quick start ends with a component that renders its own `<img>` element from the URL that [`useImage`](/reference/use-image#useImage) loads, inside a Suspense boundary and an error boundary.

## Install

```sh
npm install react-image
```

The package needs React 19 or later, and it is available only as an ES module. This example uses [`react-error-boundary`](https://www.npmjs.com/package/react-error-boundary), but any error boundary works.

## Render an image

1. Call [`useImage`](/reference/use-image#useImage) with a [Source list](/learn/sources#source-lists) in `srcList`, and render the `src` that it returns.
2. Put a `<Suspense>` element around the component, for the [loading state](/learn/use-image#suspending-while-the-image-loads).
3. Put an error boundary around the component, for the [Load failure](/learn/use-image#throwing-on-a-load-failure).

```tsx
import {Suspense} from 'react'
import {ErrorBoundary} from 'react-error-boundary'
import {useImage} from 'react-image'

function Photo() {
  const {src} = useImage({srcList: ['/photos/large.jpg', '/photos/small.jpg']})
  return <img src={src} alt='Photo' />
}

export function Page() {
  return (
    <Suspense fallback={<span>Loading…</span>}>
      <ErrorBoundary fallback={<span>No photo</span>}>
        <Photo />
      </ErrorBoundary>
    </Suspense>
  )
}
```

`Page` will render "Loading…" until a photo loads, then the `<img>` element that `Photo` renders, or "No photo" when neither URL loads.
