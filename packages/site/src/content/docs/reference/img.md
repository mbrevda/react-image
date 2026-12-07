---
title: Img
description: The Img component and its props.
sidebar:
  order: 1
---

```tsx
import {Img} from 'react-image'
```

`Img` shows an image from the first Source that loads. It shows the Loader during the load, and the Unloader when no Source loads.

`Img` has a Suspense boundary. It does not throw on a Load failure.

## Props

| Prop        | Type                                 | Default    | Description                                                                           |
| ----------- | ------------------------------------ | ---------- | ------------------------------------------------------------------------------------- |
| `src`       | `Source \| readonly Source[]`        | (required) | A Source, or a list of Sources to try in order. Refer to [Sources](/guides/sources/). |
| `loader`    | `ReactNode`                          | `null`     | Shows during the load.                                                                |
| `unloader`  | `ReactNode`                          | `null`     | Shows when no Source loads.                                                           |
| `decode`    | `boolean`                            | `true`     | Decodes the image before it shows.                                                    |
| `container` | `(children: ReactNode) => ReactNode` | (none)     | Wraps the loaded `<img>` element. It does not wrap the Loader or the Unloader.        |

`Img` gives all other props to the `<img>` element, for example `alt`, `className`, `crossOrigin`, `ref` and `onLoad`.

`crossOrigin` is also part of the load. Refer to [Images from a different origin](/guides/cross-origin/).

## Types

```ts
type Source = string | SourceFunction
type SourceFunction = (options: {signal: AbortSignal}) => Promise<string>
```

Refer to [Function Sources](/guides/function-sources/).

## Errors

`Img` does not catch errors from `loader`, `unloader` or `container`. These errors go to your error boundary.

An error in a function Source is different. The Source fails, and `Img` tries the next Source.

## Example: a container

```tsx
<Img
  src='/photo.jpg'
  alt=''
  container={(image) => <figure className='fade-in'>{image}</figure>}
/>
```
