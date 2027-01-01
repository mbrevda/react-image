---
title: Use the image source in server-rendered HTML (SSR/SSG)
description: Put the image in the server HTML with a Loader that is an image element, so the browser starts the download before hydration.
seo:
  title: Server-render an image in React (SSR and SSG)
---

This Guide ends with an [`Img`](/reference/img#Img) whose server HTML holds an `<img>` element, so the browser starts the download as it reads the HTML, and crawlers and browsers without JavaScript get the image.

It builds on [the Loader](/learn/img#the-loader) and [Img on the server](/learn/server-rendering#img-on-the-server).

## Steps

1. Pass an `<img>` element with the first Source as the `loader`.
2. Give the Loader the same `alt`, `className`, `crossOrigin`, `width`, and `height` as the [`Img`](/reference/img#Img), because [`Img`](/reference/img#Img) does not pass its props to the Loader.

## Result

```tsx collapse={1-1}
import {Img} from 'react-image'

const props = {alt: 'Profile photo', height: 400, width: 400}

export function Profile() {
  return (
    <Img
      {...props}
      src={['/photos/large.jpg', '/photos/small.jpg']}
      loader={<img {...props} src='/photos/large.jpg' />}
    />
  )
}
```

After hydration, [`Img`](/reference/img#Img) loads the first Source from the browser cache and puts its own `<img>` element in place of the Loader.

<details>
<summary>Trade-offs</summary>

- When the first Source fails, the browser shows a broken image until another Source loads, or until [`Img`](/reference/img#Img) shows the Unloader when none loads.
- When the server sends `Cache-Control: no-store` for the image, the browser downloads it twice.
- A Loader without an `<img>` element starts the download only after hydration, so other resources get the bandwidth first.

</details>
