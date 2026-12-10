---
title: Why React Image
description: The work that a plain image element leaves to each app, and what React Image does instead.
sidebar:
  order: 1
---

An `<img>` element takes one URL and gives React nothing to wait for, so an app that needs a fallback URL, a loading state, or a replacement for a broken image writes that logic again for each image. React Image moves the logic into one component and one hook that React can suspend on.

## What an `<img>` element leaves to the app

With a plain `<img>`, those three features need state and two event handlers:

```tsx collapse={1-1}
import {useState} from 'react'

export function Photo({urls}: {urls: string[]}) {
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState(false)
  if (index >= urls.length) return <span>No photo</span>
  return (
    <>
      {!loaded && <span>Loading…</span>}
      <img
        src={urls[index]}
        alt=''
        hidden={!loaded}
        onLoad={() => setLoaded(true)}
        onError={() => setIndex(index + 1)}
      />
    </>
  )
}
```

The component still has gaps:

- The browser fires `load` before the image is decoded, so a large image can paint in parts.
- A new `urls` list keeps the old `index` and `loaded` state.
- Each `Photo` downloads on its own, even when another component shows the same image.
- React cannot wait for the image, so a set of photos cannot appear together.

## What React Image does

The same photo with [`Img`](/reference/img/#Img):

```tsx collapse={1-1}
import {Img} from 'react-image'

export function Photo({urls}: {urls: string[]}) {
  return (
    <Img
      src={urls}
      alt=''
      loader={<span>Loading…</span>}
      unloader={<span>No photo</span>}
    />
  )
}
```

- [`Img`](/reference/img/#Img) tries each URL in order, decodes the image before it shows it, and starts again from the first URL when `src` changes.
- [`useImage`](/reference/use-image/#useImage) does the same work as a hook that suspends, so an image works with Suspense, transitions, and error boundaries like any other data.
- Components that show the same image share one download, and a download that no component needs anymore is stopped.
- In server rendering, the server sends the loading state, and the browser loads the image after hydration.
