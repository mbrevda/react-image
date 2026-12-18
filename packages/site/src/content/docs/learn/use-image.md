---
title: The useImage hook
description: How useImage suspends while a Source list loads, and throws an ImageLoadError on a Load failure.
sidebar:
  order: 4
---

[`useImage`](/reference/use-image/#useImage) loads a [Source list](/learn/sources/#source-lists) and returns the URL that loaded. It serves a component that renders the image itself, such as a CSS background, a `<picture>` element, or an `<img>` with its own markup.

## Suspending while the image loads

For example, a banner with a CSS background image should render only after the image has loaded. [`Img`](/reference/img/#Img) renders only an `<img>` element, not a CSS background, so it cannot be used here.

[`useImage`](/reference/use-image/#useImage) suspends the component until a Source loads, so the nearest `<Suspense>` element shows its fallback, which keeps the loading state higher in the tree than the component.

```tsx collapse={1-2}
import {Suspense} from 'react'
import {useImage} from 'react-image'

function Banner() {
  const {src} = useImage({srcList: ['/banner.avif', '/banner.jpg']})
  return <header style={{backgroundImage: `url(${src})`}} />
}

export function Page() {
  return (
    <Suspense fallback={<header className='banner-placeholder' />}>
      <Banner />
    </Suspense>
  )
}
```

## Throwing on a Load failure

The hook has no Unloader to render, so on a [Load failure](/learn/sources/#load-failures) [`useImage`](/reference/use-image/#useImage) throws an [`ImageLoadError`](/reference/image-load-error/#ImageLoadError). An error boundary around the component can catch the thrown error, and render a fallback.

```tsx collapse={1-8}
import {Suspense} from 'react'
import {ErrorBoundary} from 'react-error-boundary'
import {useImage} from 'react-image'

function Banner() {
  const {src} = useImage({srcList: ['/banner.avif', '/banner.jpg']})
  return <header style={{backgroundImage: `url(${src})`}} />
}

export function Page() {
  return (
    <Suspense fallback={<header className='banner-placeholder' />}>
      <ErrorBoundary fallback={<header className='banner-plain' />}>
        <Banner />
      </ErrorBoundary>
    </Suspense>
  )
}
```

The `errors` property of the [`ImageLoadError`](/reference/image-load-error/#ImageLoadError) holds the failure of each Source, in the order of the Source list.

An [Image group](/guides/show-images-at-the-same-time/) uses the hook to show several images at the same time.
