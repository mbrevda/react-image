---
title: Load multiple images at once
description: Show a set of images in one commit, with one Loader for the set and one Unloader for each image.
seo:
  title: Load multiple images at once in React
---

Multiple images can be grouped together so that they all appear at the same time, once each photo has loaded or failed. The group has one Loader, and each photo has its own Unloader, which shows only when that photo has a [Load failure](/learn/sources#load-failures).

It builds on [suspending while the image loads](/learn/use-image#suspending-while-the-image-loads) and [throwing on a Load failure](/learn/use-image#throwing-on-a-load-failure).

## Steps

1. Write a component that calls [`useImage`](/reference/use-image#useImage) and renders an `<img>` element.
2. Render one of these components for each photo, all under one `<Suspense>` element. Its fallback is the Loader of the group.
3. Put an error boundary around each photo, inside the `<Suspense>` element. Its fallback is the Unloader of that photo.

## Result

```tsx collapse={1-3}
import {Suspense} from 'react'
import {ErrorBoundary} from 'react-error-boundary'
import {useImage} from 'react-image'

function Photo({srcList}: {srcList: string[]}) {
  const {src} = useImage({srcList})
  return <img src={src} alt='' />
}

export function PhotoGroup({photos}: {photos: string[][]}) {
  return (
    <Suspense fallback={<span>Loading the photos…</span>}>
      {photos.map((srcList) => (
        <ErrorBoundary key={srcList.join()} fallback={<span>No photo</span>}>
          <Photo srcList={srcList} />
        </ErrorBoundary>
      ))}
    </Suspense>
  )
}
```

The Suspense fallback shows until every photo has loaded or failed, and then all photos appear in one commit. An error boundary around the `<Suspense>` element, instead of around each photo, would replace the whole group on one Load failure.
