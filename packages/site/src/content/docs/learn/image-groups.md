---
title: Image groups
description: How a set of images appears at the same time, with one Loader for the set and one Unloader for each image.
sidebar:
  order: 5
---

A gallery of [`Img`](/reference/img/#Img) elements fills in one image at a time, in the order that the downloads finish, and the layout moves as each image arrives. Each [`Img`](/reference/img/#Img) has [its own Suspense boundary](/learn/img/#its-own-suspense-boundary), so the images cannot wait for each other.

## Image group

An **Image group** is a set of images that the page shows at the same time, once each image has loaded or failed. The group has one Loader, and each image has its own Unloader, which shows only when that image has a [Load failure](/learn/sources/#load-failures).

A group is made of components that call [`useImage`](/reference/use-image/#useImage) under one `<Suspense>` element, with an error boundary around each image:

```tsx collapse={1-8}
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

The Suspense fallback shows until every image has loaded or failed, and then all images appear in one commit. Each image has its own error boundary inside the Suspense boundary, so one Load failure replaces only that image, where a boundary around the Suspense boundary would replace the whole group.
