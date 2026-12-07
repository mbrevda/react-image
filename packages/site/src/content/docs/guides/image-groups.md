---
title: Image groups
description: Show a set of images at the same time, after all of them load.
sidebar:
  order: 4
---

An **Image group** is a set of images that show at the same time, after all of them load. The group has one Loader. Each image has an Unloader. That Unloader shows only when that image has a Load failure.

Each `Img` has a Suspense boundary. Thus, each `Img` shows when its image loads. To make a group, use `useImage` in one Suspense boundary.

```tsx
import {Suspense} from 'react'
import {ErrorBoundary} from 'react-error-boundary'
import {useImage} from 'react-image'

function Photo({srcList}: {srcList: string[]}) {
  const {src} = useImage({srcList})
  return <img src={src} alt='' />
}

function PhotoGroup({photos}: {photos: string[][]}) {
  return (
    // One Loader for the group.
    <Suspense fallback={<span>Loading the photos…</span>}>
      {photos.map((srcList) => (
        // One Unloader for each image.
        <ErrorBoundary key={srcList.join()} fallback={<span>No photo</span>}>
          <Photo srcList={srcList} />
        </ErrorBoundary>
      ))}
    </Suspense>
  )
}
```

The Suspense boundary shows its fallback until all images load or fail. Then all images show at the same time.

The error boundary must be in the Suspense boundary, around each image. If the error boundary is around the Suspense boundary, one Load failure replaces the full group.

This example uses `react-error-boundary`. You can use a different error boundary.
