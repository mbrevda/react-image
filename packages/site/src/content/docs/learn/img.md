---
title: The Img component
description: How Img shows a Loader, the image, or an Unloader, and what happens when the Source list changes.
sidebar:
  order: 3
---

[`Img`](/reference/img/#Img) renders an `<img>` element for the first Source in its [Source list](/learn/sources/#source-lists) that loads. Before that, it renders a Loader, and on a [Load failure](/learn/sources/#load-failures) it renders an Unloader.

## The Loader

An image takes time to download, and an empty box or a half-painted photo looks broken during that time.

The **Loader** is the element that [`Img`](/reference/img/#Img) shows while its Source list loads. It is set with the `loader` prop, and it defaults to `null`, so by default nothing renders until the image is ready.

```tsx collapse={1-1}
import {Img} from 'react-image'

export const photo = (
  <Img src='/photo.jpg' alt='' loader={<div className='skeleton' />} />
)
```

## The Unloader

A broken-image icon tells the user nothing, and an app usually has something better to show, such as initials in place of a missing avatar.

The **Unloader** is the element that [`Img`](/reference/img/#Img) shows on a Load failure. It is set with the `unloader` prop, and it defaults to `null`, so a Load failure renders nothing in place of a broken-image icon.

```tsx collapse={1-1}
import {Img} from 'react-image'

export const avatar = (
  <Img src='/avatars/42.jpg' alt='' unloader={<span className='initials'>MB</span>} />
)
```

[`Img`](/reference/img/#Img) never throws on a Load failure, so nothing reaches an error boundary or the console.

## Its own Suspense boundary

[`Img`](/reference/img/#Img) holds a Suspense boundary with the Loader as its fallback. No `<Suspense>` element is needed around it, and each [`Img`](/reference/img/#Img) shows its image as soon as that image loads, independently of the other images. Images that appear together are an [Image group](/guides/show-images-at-the-same-time/).

## Changing `src`

A new Source list in `src` starts a new load, and the Loader shows until it finishes. This also holds inside `startTransition`, because the Suspense boundary in [`Img`](/reference/img/#Img) has the Source list as its `key`, so React treats each list as new content. The Guide [Keep the old image on screen while the next one loads](/guides/keep-the-old-image/) uses the previous image as the Loader.

## Props for the `<img>` element

All other props of [`Img`](/reference/img/#Img), [`ref`](https://react.dev/learn/manipulating-the-dom-with-refs) included, go to the `<img>` element. The `<img>` element exists only after the image loads, so a `ref` gets an element that already has its image.

## Wrapping the image

The `container` prop is a function that receives the `<img>` element and returns what renders in its place. It wraps only the `<img>` element, never the Loader or the Unloader.

```tsx collapse={1-1}
import {Img} from 'react-image'

export const photo = (
  <Img
    src='/harbor.jpg'
    alt='The harbor at dawn'
    container={(image) => (
      <figure>
        {image}
        <figcaption>The harbor at dawn</figcaption>
      </figure>
    )}
  />
)
```

<details>
<summary>Errors in loader, unloader, and container</summary>

[`Img`](/reference/img/#Img) does not catch an error thrown while `loader`, `unloader`, or `container` renders, so it reaches the nearest error boundary. An error in a function Source fails only that Source, and the next Source in the list is tried.

</details>

[`Img`](/reference/img/#Img) shares its loading code with the [`useImage`](/reference/use-image/#useImage) hook, which loads a Source list for a component that renders the image itself.
