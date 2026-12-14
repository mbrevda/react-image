---
title: Function Sources
description: How a function Source loads an image with code, such as a fetch with a header, and why the function keeps one identity between renders.
sidebar:
  order: 7
---

Loading some images is less straigforward that a simple `GET` that `<img>` does. For example,  a request with an `Authorization` header, a signed URL from an API, or a blob from IndexedDB. A function Source runs that code and resolves to the URL to load.

## Function Sources

A function Source is a [`SourceFunction`](/reference/source/#SourceFunction): a function that receives `{signal}` and returns a promise of a URL. The library calls it when its turn in the [Source list](/learn/sources/#source-lists) comes, and then loads the URL like a string Source, so [decoding](/learn/decoding-and-the-cache/#decoding) and `crossOrigin` still apply.

```tsx collapse={1-2}
import {Img} from 'react-image'
declare const token: string

async function privatePhoto({signal}: {signal: AbortSignal}): Promise<string> {
  const response = await fetch('/api/photo', {
    headers: {Authorization: `Bearer ${token}`},
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return URL.createObjectURL(await response.blob())
}

export const photo = <Img src={privatePhoto} alt='Private photo' />
```

`signal` [stops the download](/learn/downloads-that-stop/), allowing the current operation to aborted early. If the returned url is `blob:` URL, it is kept in the cache, where another component can show it later. It is not revoked.

## Function identity

The [cache key](/learn/decoding-and-the-cache/#the-cache) holds the identity of each function Source, not its code, so a new function is a new Source and starts a new load. A function created during render is new on each render, and it needs to be re-run. While it's result is stored in the cache, the value wont be loaded next time as function source is different from it's previous run.

To ensure a function has a stable identity:

- it can be defined outside of the Component.
- it can be wrapped in `useCallback`

```tsx collapse={2-3} ins={1,8,9} ins="useCallback(" ins="({signal}: {signal: AbortSignal}) =>" ins=/signal[)](,)$/
import {useCallback} from 'react'
import {Img} from 'react-image'
declare function avatarUrl(userId: string, signal: AbortSignal): Promise<string>

export function Avatar({userId}: {userId: string}) {
  const source = useCallback(
    ({signal}: {signal: AbortSignal}) => avatarUrl(userId, signal),
    [userId],
  )

  // source is always the same while userId stays the same
  return <Img src={source} alt='' />
}
```

`useCallback` works in `Avatar` because `Avatar` never suspends: the Suspense boundary is inside [`Img`](/reference/img/#Img). A component that calls [`useImage`](/reference/use-image/#useImage) suspends before its first render commits, and React keeps no hooks from a render that was never committed, so `useCallback` in that component returns a new function each time. Instead, define the function Source for [`useImage`](/reference/use-image/#useImage) outside of the render function, or in a parent component that does not suspend.

During development, the library will want in the console when it sees a function source with an unstable identify.
