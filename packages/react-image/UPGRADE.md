## 5.0.0

### Requirements

- You must use React 19 or later. If you use React 18, continue to use version 4.
- Import the package as an ES module. Version 5 has no CommonJS build and no UMD build.

### `Img`

`Img` now has a Suspense boundary. You do not need a `<Suspense>` element above it.

| Version 4           | Version 5                                                               |
| ------------------- | ----------------------------------------------------------------------- |
| `useSuspense`       | This prop is removed. `Img` always uses its boundary.                   |
| `crossorigin`       | Use `crossOrigin`. `Img` gives it to the `<img>` element.               |
| `imgPromise`        | This prop is removed. Use a function Source. Refer to the next section. |
| `loaderContainer`   | This prop is removed. Put the wrapper element in `loader`.              |
| `unloaderContainer` | This prop is removed. Put the wrapper element in `unloader`.            |

Other changes:

- When no Source loads, `Img` shows the Unloader. It does not throw an error. Your error boundary and the console do not get an error.
- `Img` gives `ref` to the `<img>` element.
- When `src` changes, `Img` shows the Loader during the load. This is also true in `startTransition`.
- On the server, `Img` renders the Loader. The image loads in the browser after hydration.
- When `Img` unmounts, the library stops a pending download after approximately 500 ms. If a different component uses the same image, the download continues.

### `useImage`

`useImage` now always suspends while the Sources load. Put a `<Suspense>` element above the component.

When no Source loads, `useImage` throws an `ImageLoadError`. Put an error boundary above the component.

| Version 4     | Version 5                                                                 |
| ------------- | ------------------------------------------------------------------------- |
| `useSuspense` | This option is removed. The hook always suspends.                         |
| `imgPromise`  | This option is removed. Use a function Source. Refer to the next section. |
| `isLoading`   | Do not use this value. It is always `false`.                              |
| `error`       | Do not use this value. It is always `null`.                               |

`useImage` has two new options: `decode` and `crossOrigin`.

### Replace `imgPromise` with a function Source

A Source can now be a function. The library gives the function an object with an `AbortSignal` (`{signal}`). The function returns a promise of a URL. The `<img>` element must be able to show the image at that URL.

Version 4:

```jsx
<Img src='/photo.jpg' imgPromise={myLoad} />
```

Version 5:

```jsx
// Make the function one time, outside the component.
async function photo({signal}) {
  await myLoad('/photo.jpg', signal)
  return '/photo.jpg'
}

function Photo() {
  return <Img src={photo} />
}
```

Make the function outside the component. Or, keep the function with `useCallback` in a component that does not suspend.

Do not use `useCallback` in the component that calls `useImage`. When a component suspends before its first render completes, React does not keep its hooks. Thus, `useCallback` gives a new function at each render.

A new function at each render starts a new load at each render. In development, the library writes a warning to the console when this occurs.

The library loads the URL from the function with an `Image` object, the same as a string Source. Thus, the browser downloads the image again if the image is not in its cache. If your function downloads the image with `fetch`, return a `blob:` URL of the result.

### Empty Source list

An empty Source list is now a Load failure. `Img` shows the Unloader, and `useImage` throws an `ImageLoadError`. Version 4 called `imgPromise` with `undefined`.

## 4.0.0

All exports are now named exports. Change this import:

```js
import Img from 'react-image'
```

to this import:

```js
import {Img} from 'react-image'
```

## 3.0.0

You must use React 16.8 or later. This version uses hooks.

## 1.0.0

These changes are only for users of the original `react-image` package:

- `srcSet` is not available.
- The `onLoad` and `onError` callbacks are not available.
- `lazy` is removed from the library.

If you need one of these props, send a pull request. Or, open an issue to discuss your use case.
