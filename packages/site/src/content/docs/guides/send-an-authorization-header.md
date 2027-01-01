---
title: Send an authorization header with an image request
description: Load a private image with fetch and an Authorization header, and show it with Img.
seo:
  title: Send an Authorization header with an image in React
---

This Guide ends with an [`Img`](/reference/img#Img) that loads a private photo with a `fetch` request that sends an `Authorization` header.

It builds on [function Sources](/learn/function-sources#function-sources) and [function identity](/learn/function-sources#function-identity).

## Steps

1. Write a [`SourceFunction`](/reference/source#SourceFunction) at module level that fetches the image with the header and the `signal`, and returns a `blob:` URL.
2. Pass the function to `src`, alone or in a [Source list](/learn/sources#source-lists) before a public URL.

## Result

```tsx collapse={1-2}
import {Img, type SourceFunction} from 'react-image'
declare function getToken(): string

const privatePhoto: SourceFunction = async ({signal}) => {
  const response = await fetch('/api/photo', {
    headers: {Authorization: `Bearer ${getToken()}`},
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return URL.createObjectURL(await response.blob())
}

export function Photo() {
  return <Img src={[privatePhoto, '/photos/public.jpg']} alt='Photo' />
}
```

When the response is not `ok`, `privatePhoto` rejects, so `/photos/public.jpg` loads in its place.
