---
title: Why React Image
description: The work that a plain image element leaves to each app, and what React Image does instead.
seo:
  title: React img loading state and error handling
sidebar:
  order: 1
---

Loading states and error handling for a plain `<img>` element take a lot of wiring in React. An `<img>` element takes one URL and gives React nothing to wait for, so an app that needs a fallback URL, a loading state, or a replacement for a broken image writes that logic again for each image. React Image puts that logic in one component and one hook, both of which suspend.

## Without React Image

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
- The `index` and `loaded` state need to be reset each time a new `urls` prop arrives.
- The same image downloads again when another component shows it at the same time.
- React cannot wait for the image, so a set of photos cannot appear together.

## With React Image

The same photo with [`Img`](/reference/img#Img):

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

- [`Img`](/reference/img#Img) tries each URL in order, decodes the image before it shows it, and starts again from the first URL when `src` changes.
- [`useImage`](/reference/use-image#useImage) does the same work as a hook that suspends, so an image works with Suspense, transitions, and error boundaries like any other data.
- Components that show the same image share one download, and a download that no component needs anymore is aborted.
- During server-side rendering, the server sends the loading state, and the browser loads the image after hydration.
