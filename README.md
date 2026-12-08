# React Image 🏝 🏖 🏜

[![npm](https://img.shields.io/npm/v/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![npm](https://img.shields.io/npm/l/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![npm](https://img.shields.io/npm/dt/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![npm](https://img.shields.io/npm/dm/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![Known Vulnerabilities](https://snyk.io/test/github/mbrevda/react-image/badge.svg)](https://snyk.io/test/github/mbrevda/react-image)

**React Image** is an `<img>` tag replacement and a hook for [React](https://react.dev). If an image does not load, it tries the next image in a list.

You can give one or more fallback images. **React Image** tries them in order, until one image loads. The component can show a React element (for example, a spinner) during the load. It can show a different element when no image loads. With the hook, use [`<Suspense>`](https://react.dev/reference/react/Suspense) and its `fallback` prop for the same result.

The `Img` component uses the `useImage` hook. The hook has all the logic that loads images. It uses React Suspense: React does not show the component until the browser downloads and decodes the image.

## Getting started

Install `react-image` with npm:

```sh
npm install react-image
```

The package is an ES module only. The version 4 UMD file is not available.

## Dependencies

`react-image` has no dependencies. You must use `react` and `react-dom` 19 or later.

## Documentation

You can use the `Img` component, or the `useImage` hook.

### useImage()

The `useImage` hook adds the logic of `react-image` to your component. Put the component in a `<Suspense>` element. React shows the `fallback` until the image is ready. For example, show a spinner.

When no image loads, the hook throws an `ImageLoadError`. To catch it and show a different element, use an [error boundary](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary).

Example:

```tsx
import {Suspense} from 'react'
import {useImage} from 'react-image'

function MyImageComponent() {
  const {src} = useImage({srcList: 'https://www.example.com/foo.jpg'})

  return <img src={src} />
}

export default function MyComponent() {
  return (
    <Suspense fallback={<span>Loading…</span>}>
      <MyImageComponent />
    </Suspense>
  )
}
```

### `useImage` API

- `srcList`: a Source, or a list of Sources. `useImage` tries them one at a time. It returns when the first Source loads. A Source is a URL, or a function that gives a URL. Refer to [Load an image with your code](#load-an-image-with-your-code).
- `decode`: boolean. The default is `true`. Refer to [Decode before paint](#decode-before-paint).
- `crossOrigin`: `'anonymous'` or `'use-credentials'`. Refer to [Loading images with a CORS policy](#loading-images-with-a-cors-policy).

**Returns:**

- `src`: the URL of the image that loaded.

`isLoading` and `error` are deprecated. `isLoading` is always `false`, and `error` is always `null`.

### The `Img` component

Import `Img`:

```tsx
import {Img} from 'react-image'
```

Then give a Source for the image:

```tsx
const myComponent = () => <Img src='https://www.example.com/foo.jpg' />
```

The result is:

```html
<img src="https://www.example.com/foo.jpg" />
```

If the image does not load, `Img` **does not show the `<img>` element**. Thus, the page does not show a "broken" image.

`Img` gives all other props to the `<img>` element, for example `alt`, `className`, `ref` and `onLoad`.

### Multiple fallback images

When `src` is a list, `Img` tries the images in order. It starts at the first image, and it stops when an image loads.

```tsx
const myComponent = () => (
  <Img
    src={['https://www.example.com/foo.jpg', 'https://www.example.com/bar.jpg']}
  />
)
```

`react-image` keeps the result of each list until the page reloads. If a list did not load, `react-image` does not try it again.

### Show a "spinner" or a different element before the image loads

```tsx
const myComponent = () => (
  <Img
    src={['https://www.example.com/foo.jpg', 'https://www.example.com/bar.jpg']}
    loader={/* any valid React element */}
  />
)
```

If the image loaded before (after the last page load), `Img` does not show the loader. It shows the image immediately.

On the server, `Img` renders the loader. The image loads in the browser, after hydration.

### Show a fallback element if no image loads

```tsx
const myComponent = () => (
  <Img
    src={['https://www.example.com/foo.jpg', 'https://www.example.com/bar.jpg']}
    unloader={/* any valid React element */}
  />
)
```

### Decode before paint

By default, `react-image` uses [`HTMLImageElement.decode()`](https://html.spec.whatwg.org/multipage/embedded-content.html#dom-img-decode). The browser decodes the image before `react-image` shows it. Thus, the browser does not stop or flash while it decodes the image. For vector images (for example, SVG), this is less important.

To show the image before it is decoded, set `decode` to `false`. This option applies to `Img` and to `useImage`.

```tsx
const myComponent = () => (
  <Img src='https://www.example.com/foo.jpg' decode={false} />
)
```

### Loading images with a CORS policy

An image from a different domain can have a [CORS policy](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/crossorigin). Then you can need the `crossOrigin` prop. For example:

```tsx
const myComponent = () => (
  <Img src='https://www.example.com/foo.jpg' crossOrigin='anonymous' />
)
```

`Img` gives `crossOrigin` to the load and to the `<img>` element. `useImage` also has a `crossOrigin` option.

### Load an image with your code

A Source can be a function. Use a function when a URL is not sufficient, for example to send a header. The function gets an `AbortSignal`, and it returns a promise of a URL.

```tsx
async function privatePhoto({signal}: {signal: AbortSignal}) {
  const response = await fetch('/api/photo', {signal})
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return URL.createObjectURL(await response.blob())
}

const myComponent = () => <Img src={privatePhoto} />
```

Make the function outside the component. A new function is a new Source, and it starts a new load. In version 4, the `imgPromise` option did this work.

### Animations and other advanced uses

To do more with the image, use the `container` prop. `container` gets the `<img>` element, and it returns the element to show.

For example, to animate the image when it shows:

```tsx
<Img
  src='https://www.example.com/foo.jpg'
  container={(children) => <div className='foo'>{children}</div>}
/>
```

`container` wraps only the `<img>` element. It does not wrap the loader or the unloader.

## Recipes

### Render the image only when it is visible (lazy rendering)

**React Image** tries to load the images immediately. On a page with many images, this can be a problem. You can render `Img` only when it is visible in the viewport. To do this, use a library such as [`react-intersection-observer`](https://www.npmjs.com/package/react-intersection-observer). Here is an example (not tested):

```tsx
import {Img} from 'react-image'
import {InView} from 'react-intersection-observer'

const myComponent = () => (
  <InView triggerOnce>
    {({inView, ref}) => (
      <div ref={ref}>
        {inView && <Img src='https://www.example.com/foo.jpg' />}
      </div>
    )}
  </InView>
)
```

Note: to load the images below the visible part of the page later, **React Image** is not necessary. Use the usual HTML `<img>` element and `loading="lazy"`. Refer to [Lazy loading](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading).

### Animate image loading

Refer to [Animations and other advanced uses](#animations-and-other-advanced-uses).

## More documentation

- The guides and the API reference are in [`packages/site/src/content/docs`](https://github.com/mbrevda/react-image/tree/master/packages/site/src/content/docs).
- To upgrade from version 4, refer to [UPGRADE.md](https://github.com/mbrevda/react-image/blob/master/packages/react-image/UPGRADE.md).
- To contribute, refer to [CONTRIBUTING.md](https://github.com/mbrevda/react-image/blob/master/CONTRIBUTING.md).

## License

`react-image` is available under the MIT License.

## BrowserStack

This project is tested with BrowserStack.
