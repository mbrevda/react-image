---
title: Fade in an image when it loads
description: Fade in the image that Img renders, with the Web Animations API.
seo:
  title: Fade in an image on load in React
---

This Guide ends with an [`Img`](/reference/img#Img) whose image fades in over 300 ms when it appears, with no external CSS.

It builds on [props for the `<img>` element](/learn/img#props-for-the-img-element).

## Steps

1. Write a ref callback that calls `animate` on its element.
2. Pass it as the `ref` of [`Img`](/reference/img#Img). The `<img>` element mounts only when the image has loaded and decoded, so the animation starts when the image appears.

## Result

```tsx collapse={1-1}
import {Img} from 'react-image'

function fadeIn(image: HTMLImageElement | null): void {
  image?.animate([{opacity: 0}, {opacity: 1}], {duration: 300})
}

export function Photo() {
  return <Img ref={fadeIn} src='/photo.jpg' alt='' />
}
```

An image that is already in the [cache](/learn/decoding-and-the-cache#caching) fades in too, because its `<img>` element mounts again.
