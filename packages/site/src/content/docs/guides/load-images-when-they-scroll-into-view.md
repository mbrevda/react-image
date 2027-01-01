---
title: Load images when they scroll into view
description: Render Img only when its place on the page comes near the viewport, with an IntersectionObserver.
seo:
  title: Lazy load images on scroll in React
---

This Guide ends with a `LazyImg` component that starts the load of an [`Img`](/reference/img#Img) only when its place on the page is within 200 pixels of the viewport.

`loading='lazy'` on [`Img`](/reference/img#Img) does not delay the load, because the library downloads the image with an `Image` object before the `<img>` element exists. For an image with one Source and no Loader or Unloader, a plain `<img loading='lazy'>` is enough.

## Steps

1. Render a wrapper element, and observe it with an `IntersectionObserver` in a ref callback.
2. When the wrapper comes near the viewport, set a state flag and disconnect the observer.
3. Render the [`Img`](/reference/img#Img) only when the flag is set, and the Loader before that.

## Result

```tsx collapse={1-2}
import {useCallback, useState} from 'react'
import {Img, type ImgProps} from 'react-image'

export function LazyImg(props: ImgProps) {
  const [visible, setVisible] = useState(false)

  const observe = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setVisible(true)
        observer.disconnect()
      },
      {rootMargin: '200px'},
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return <div ref={observe}>{visible ? <Img {...props} /> : props.loader}</div>
}
```

`LazyImg` takes the same props as [`Img`](/reference/img#Img), through [`ImgProps`](/reference/img#ImgProps).
