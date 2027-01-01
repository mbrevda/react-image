---
title: Load a private image with a signed URL
description: Load an image from private storage, such as an Amazon S3 bucket, with a short-lived signed URL from an API.
seo:
  title: Load a private S3 image with a signed URL in React
---

This Guide ends with an [`Img`](/reference/img#Img) that loads a photo from a private Amazon S3 bucket with a [presigned URL](https://docs.aws.amazon.com/AmazonS3/latest/userguide/ShareObjectPreSignedURL.html). The token is in the query string of the URL, so the browser loads it with a plain `GET` request, and no `blob:` URL is needed.

It builds on [function Sources](/learn/function-sources#function-sources) and [function identity](/learn/function-sources#function-identity).

## Steps

1. On the server, add an API route that checks the user and returns a signed URL for the photo, for example from `getSignedUrl` in `@aws-sdk/s3-request-presigner`.
2. Write a [`SourceFunction`](/reference/source#SourceFunction) that requests the signed URL from the route with the `signal`, and returns it.
3. Keep the function stable with `useCallback`, and pass it to `src`.

## Result

```tsx collapse={1-2} mark={6-13}
import {useCallback} from 'react'
import {Img, type SourceFunction} from 'react-image'

export function PrivatePhoto({photoKey}: {photoKey: string}) {
  const source = useCallback<SourceFunction>(
    async ({signal}) => {
      const query = new URLSearchParams({key: photoKey})
      const response = await fetch(`/api/signed-url?${query}`, {signal})
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const {url} = (await response.json()) as {url: string}
      return url
    },
    [photoKey],
  )
  return <Img src={source} alt='' />
}
```

Each `PrivatePhoto` has its own function, so each one requests its own signed URL, and a `PrivatePhoto` that mounts again requests a new one. The URL only has to stay valid from the request until the download, so a short expiry, such as five minutes, is enough.
