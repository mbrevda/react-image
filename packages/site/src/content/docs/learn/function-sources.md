---
title: Function Sources
description: How a function Source loads an image with code, such as a fetch with a header, and why the function keeps one identity between renders.
sidebar:
  order: 7
---

Some images need code before they load: a request with an `Authorization` header, a signed URL from an API, or a blob from IndexedDB. A function Source runs that code and resolves to the URL to load.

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

The Source fails, and the next Source is tried, when the promise rejects, when it resolves to something other than a non-empty string, or when the URL does not load. The `signal` aborts when the library [stops the download](/learn/downloads-that-stop/), so a `fetch` that receives it stops too. A `blob:` URL stays in the cache, where another component can show it later, so it is not revoked.

## Function identity

The [cache key](/learn/decoding-and-the-cache/#the-cache) holds the identity of each function Source, not its code, so a new function is a new Source and starts a new load. A function created during render is new on each render, and in development the library warns in the console when it sees one.

A function defined at module level has one identity. A function that needs props keeps its identity with `useCallback`:

```tsx collapse={1-3}
import {useCallback} from 'react'
import {Img} from 'react-image'
declare function avatarUrl(userId: string, signal: AbortSignal): Promise<string>

export function Avatar({userId}: {userId: string}) {
  const source = useCallback(
    ({signal}: {signal: AbortSignal}) => avatarUrl(userId, signal),
    [userId],
  )
  return <Img src={source} alt='' />
}
```

`useCallback` works in `Avatar` because `Avatar` never suspends: the Suspense boundary is inside [`Img`](/reference/img/#Img). A component that calls [`useImage`](/reference/use-image/#useImage) suspends before its first render commits, and React keeps no hooks from a render that never committed, so `useCallback` in that component returns a new function each time. A function Source for [`useImage`](/reference/use-image/#useImage) is defined at module level, or in a parent component that does not suspend.
