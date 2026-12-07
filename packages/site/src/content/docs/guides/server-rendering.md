---
title: Server rendering
description: How Img and useImage operate with server rendering and React Server Components.
sidebar:
  order: 5
---

The server cannot load or decode images. Thus, the server never loads an image.

## `Img`

On the server, `Img` renders the **Loader**. The first browser render also shows the Loader. Thus, hydration has no mismatch. After hydration, the image loads in the browser.

### Show the image in the server output

To put the image in the server output, set the Loader to an `<img>` element with the first Source.

```tsx
<Img
  src={['/photos/large.jpg', '/photos/small.jpg']}
  alt='Profile photo'
  loader={<img src='/photos/large.jpg' alt='Profile photo' />}
/>
```

The browser starts the download when it reads the HTML. Search engines and browsers without JavaScript also get the image. After hydration, `Img` loads the first Source from the browser cache. Then `Img` replaces the Loader with its `<img>` element.

- `Img` does not give its props to the Loader. Give the same `alt`, `className`, `width` and `height` to the two elements.
- If the first Source does not load, the browser shows a broken image. The broken image stays until a different Source loads.
- If the server sends `Cache-Control: no-store`, the browser downloads the image two times.
- To start the download after hydration, use a Loader without an `<img>` element. For example, do this to load other resources first.

## `useImage`

On the server, `useImage` throws a special error. React sends the fallback of the nearest Suspense boundary, and renders that part again in the browser. In development, React writes one recoverable-error message for this error. This is normal.

## React Server Components

The package starts with the `'use client'` directive. You can render `Img` in a Server Component. React renders it as a Client Component. Call `useImage` only in a Client Component file, because a Server Component cannot call a hook.

A function Source cannot go from a Server Component to a Client Component, because React cannot serialize a function. Make the function in a Client Component file.
