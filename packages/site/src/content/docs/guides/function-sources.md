---
title: Function Sources
description: Load an image with your code, for example with fetch.
sidebar:
  order: 2
---

A Source can be a function. Use a function Source when a URL is not sufficient. For example, to send a header, or to make the URL after a different request.

## The function

The function gets an object with an `AbortSignal`. It returns a promise of a URL that `<img>` can show.

```ts
type SourceFunction = (options: {signal: AbortSignal}) => Promise<string>
```

After the promise resolves, the library loads the URL. Thus, `decode` and `crossOrigin` also apply to a function Source. If the promise rejects, the Source fails, and the library tries the next Source. The Source also fails if the promise gives an empty string, or a URL that does not load.

## Example: send a header

```tsx
import {Img} from 'react-image'

async function privatePhoto({signal}: {signal: AbortSignal}) {
  const response = await fetch('/api/photo', {
    headers: {Authorization: `Bearer ${token}`},
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return URL.createObjectURL(await response.blob())
}

function Photo() {
  return <Img src={privatePhoto} alt='Private photo' />
}
```

Give the `signal` to `fetch`. When the library cancels the load, the request stops. Refer to [Downloads that stop](/guides/cancel/).

Do not revoke the `blob:` URL. The cache keeps the URL, and a different component can show it later.

## Make the function one time

The cache key uses the identity of the function. A new function is a new Source, and it starts a new load.

:::caution
Do not make the function during render. If the component makes a new function at each render, each render starts a new load. In development, the library writes a warning when this occurs.
:::

Make the function outside the component. If the function uses a value from the component, keep it with `useCallback`. Use `useCallback` in a component that does not suspend, for example a component that renders `Img`. When a component suspends before its first render completes, React does not keep its hooks. Thus, in the component that calls `useImage`, `useCallback` gives a new function each time.

```tsx
function Avatar({userId}: {userId: string}) {
  const source = useCallback(
    async ({signal}: {signal: AbortSignal}) => avatarUrl(userId, signal),
    [userId],
  )
  return <Img src={source} alt='' />
}
```
