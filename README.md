# React Image

[![npm](https://img.shields.io/npm/v/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![npm](https://img.shields.io/npm/l/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)
[![npm](https://img.shields.io/npm/dm/react-image.svg?style=flat-square)](https://www.npmjs.com/package/react-image)

React Image loads an image from a Source list, one URL or function at a time, and renders the first one that loads. It shows a Loader while the list loads and an Unloader when no Source loads. It has an `Img` component and a `useImage` hook for Suspense, and needs React 19 or later.

```sh
npm install react-image
```

```tsx
import {Img} from 'react-image'

export function Profile() {
  return (
    <Img
      src={['/photos/large.jpg', '/photos/small.jpg']}
      alt='Profile photo'
      loader={<span>Loading…</span>}
      unloader={<span>No photo</span>}
    />
  )
}
```

`Profile` shows "Loading…" until a photo loads, then the `<img>` element, or "No photo" when neither URL loads.

## Documentation

The docs are in [`packages/site/src/content/docs`](https://github.com/mbrevda/react-image/tree/master/packages/site/src/content/docs):

- Quick starts for [`Img`](https://github.com/mbrevda/react-image/blob/master/packages/site/src/content/docs/start/img.md) and [`useImage`](https://github.com/mbrevda/react-image/blob/master/packages/site/src/content/docs/start/use-image.md)
- [Learn](https://github.com/mbrevda/react-image/tree/master/packages/site/src/content/docs/learn), which explains how the library loads images
- [Guides](https://github.com/mbrevda/react-image/tree/master/packages/site/src/content/docs/guides) for specific tasks, such as [the upgrade from version 4](https://github.com/mbrevda/react-image/blob/master/packages/site/src/content/docs/guides/upgrade-from-version-4.md)
- [Reference](https://github.com/mbrevda/react-image/tree/master/packages/site/src/content/docs/reference) for each export

## License

React Image is available under the MIT License.

## BrowserStack

This project is tested with BrowserStack.
