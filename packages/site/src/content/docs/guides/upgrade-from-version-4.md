---
title: Upgrade from version 4
description: The changes from react-image 4 to 5, and the code for each one.
---

This Guide ends with an app that runs on react-image 5. Version 5 needs React 19 or later and ships only as an ES module, so an app on React 18 or on CommonJS stays on version 4.

It builds on [the Loader and the Unloader](/learn/img/#the-loader) and [Load failures](/learn/sources/#load-failures).

## Steps

1. Install version 5.

   ```sh
   npm install react-image@5
   ```

2. Change the [`Img`](/reference/img/#Img) props in the table below.
3. Put a `Suspense` boundary and an error boundary around each component that calls [`useImage`](/reference/use-image/#useImage), and remove the `useSuspense`, `isLoading`, and `error` code.
4. Replace each `imgPromise` with a [function Source](/learn/function-sources/).
5. Handle each Source list that can be empty, which is now a Load failure.

## Img props

[`Img`](/reference/img/#Img) has its own Suspense boundary, so a `Suspense` element around it is no longer needed.

| Version 4 prop      | Version 5                                                  |
| ------------------- | ---------------------------------------------------------- |
| `useSuspense`       | Removed                                                    |
| `crossorigin`       | `crossOrigin`, which is also passed to the `<img>` element |
| `imgPromise`        | Removed in favor of a function Source                      |
| `loaderContainer`   | Removed; the wrapper element goes in `loader`              |
| `unloaderContainer` | Removed; the wrapper element goes in `unloader`            |

[`Img`](/reference/img/#Img) also behaves differently in five ways:

- A Load failure shows the Unloader and throws no error, so nothing reaches an error boundary or the console.
- `ref` is passed to the `<img>` element.
- A change of `src` shows the Loader during the new load, even inside `startTransition`.
- On the server, [`Img`](/reference/img/#Img) renders the Loader, and the image loads in the browser after hydration.
- When [`Img`](/reference/img/#Img) unmounts, a pending download stops after about 500 ms, unless another component uses the same image.

## useImage

[`useImage`](/reference/use-image/#useImage) always [suspends](/learn/use-image/#suspending-while-the-image-loads) while the Source list loads, and [throws](/learn/use-image/#throwing-on-a-load-failure) an [`ImageLoadError`](/reference/image-load-error/#ImageLoadError) on a Load failure.

| Version 4 field | Version 5                             |
| --------------- | ------------------------------------- |
| `useSuspense`   | Removed                               |
| `imgPromise`    | Removed in favor of a function Source |
| `isLoading`     | Deprecated, and always `false`        |
| `error`         | Deprecated, and always `null`         |

The `decode` and `crossOrigin` options are new.

## Replace imgPromise

A function Source receives `{signal}` and returns a promise of a URL that an `<img>` element can show. In version 4, the custom load went in `imgPromise`:

```diff
- <Img src='/photo.jpg' imgPromise={myLoad} />
+ <Img src={photo} />
```

In version 5, the same load is a function Source, created once outside the component:

```tsx collapse={1-3}
import {Img} from 'react-image'

declare function myLoad(url: string, signal: AbortSignal): Promise<void>

async function photo({signal}: {signal: AbortSignal}): Promise<string> {
  await myLoad('/photo.jpg', signal)
  return '/photo.jpg'
}

export function Photo() {
  return <Img src={photo} alt='' />
}
```

The returned URL is loaded with an `Image` object, like a string Source, so the browser downloads the image again unless it is in the browser cache. To avoid the second download, the function downloads the image with `fetch` and returns a `blob:` URL of the response. [Function identity](/learn/function-sources/#function-identity) explains why the function lives outside the component.

## Empty Source lists

An empty Source list is a Load failure: [`Img`](/reference/img/#Img) shows the Unloader, and [`useImage`](/reference/use-image/#useImage) throws an [`ImageLoadError`](/reference/image-load-error/#ImageLoadError). Version 4 called `imgPromise` with `undefined`.
