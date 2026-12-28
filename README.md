<div align="center">

# React Image

An image component and hook for React that try a list of URLs in order, with a loading state and a replacement for a broken image.

[![npm version](https://img.shields.io/npm/v/react-image?style=flat-square&color=0969da)](https://www.npmjs.com/package/react-image)
[![npm downloads](https://img.shields.io/npm/dm/react-image?style=flat-square&color=0969da)](https://www.npmjs.com/package/react-image)
[![MIT license](https://img.shields.io/npm/l/react-image?style=flat-square&color=0969da)](https://github.com/mbrevda/react-image/blob/master/LICENSE)

**[Documentation](https://react-image.moshebrevda.com)** ·
[Quick start](https://react-image.moshebrevda.com/start/img/) ·
[Playground](https://react-image.moshebrevda.com/playground/) ·
[Upgrade from version 4](https://react-image.moshebrevda.com/upgrade/from-version-4/)

<picture>
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mbrevda/react-image/master/.github/demo.svg#stacked-still" width="360" height="552">
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/mbrevda/react-image/master/.github/demo.svg#stacked" width="360" height="552">
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mbrevda/react-image/master/.github/demo.svg#still" width="680" height="300">
  <img src="https://raw.githubusercontent.com/mbrevda/react-image/master/.github/demo.svg" width="680" height="300" alt="Img shows a spinner while it tries large.jpg. That URL fails, so Img tries small.jpg, which loads and shows. When both URLs fail, Img shows the text No photo.">
</picture>

</div>

## Install

```sh
npm install react-image
```

Version 5 needs React 19 or later and ships only as an ES module. [Version 4](https://www.npmjs.com/package/react-image/v/4.1.0) supports CommonJS and React 16.8 or later.

## Usage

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

The [`useImage`](https://react-image.moshebrevda.com/start/use-image/) hook returns the URL that loaded, for a component that renders its own `<img>` element. It suspends while the image loads and throws when every URL fails, so the component goes inside a Suspense boundary and an error boundary.

## Features

- **Fallback URLs:** the URLs in `src` are tried in order, and the ones after the first that loads are never requested.
- **No broken images:** `loader` shows during the load, and `unloader` shows when every URL fails.
- **No partial paint:** by default, an image is decoded before it shows.
- **Shared downloads:** components that show the same image share one download. If it is still pending when the last `Img` that uses it unmounts, the download stops.
- **Custom requests:** a [function](https://react-image.moshebrevda.com/learn/function-sources/) in place of a URL can get a signed URL from an API or send an `Authorization` header.
- **Server rendering:** the server sends the loading state, and the browser loads the image after hydration.

## Documentation

| Section                                                                              | Content                                           |
| ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| [Learn](https://react-image.moshebrevda.com/learn/why/)                              | How loading, caching, and server rendering work   |
| [Guides](https://react-image.moshebrevda.com/guides/fade-in-an-image-when-it-loads/) | Fades, lazy loading, signed URLs, and other tasks |
| [Reference](https://react-image.moshebrevda.com/reference/img/)                      | Every prop, option, and type                      |
| [Playground](https://react-image.moshebrevda.com/playground/)                        | Slow and failed loads to try in the browser       |

## Contributing

Bugs and ideas are welcome in [GitHub issues](https://github.com/mbrevda/react-image/issues). The development setup is in [`CONTRIBUTING.md`](https://github.com/mbrevda/react-image/blob/master/CONTRIBUTING.md).

This project is tested with BrowserStack.

## License

[MIT](https://github.com/mbrevda/react-image/blob/master/LICENSE)
