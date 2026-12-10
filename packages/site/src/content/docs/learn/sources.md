---
title: Sources and Load failures
description: How React Image tries a list of URLs in order, and what happens when none of them loads.
sidebar:
  order: 2
---

Every image that React Image shows comes from a Source list: one or more Sources, tried in order until one loads.

## Sources

A **Source** is one URL, or one function that returns a promise of a URL. A URL covers most images. A [function Source](/learn/function-sources/) covers an image that needs code before it loads, such as a request with an `Authorization` header.

## Source lists

An `<img>` element takes one URL. When that URL fails, the element shows a broken-image icon, and a second URL needs an `onError` handler and state.

A **Source list** is the Sources in their order, loaded one at a time. The first Source that loads is the result, and the Sources after it are never requested.

```tsx collapse={1-1}
import {Img} from 'react-image'

export const photo = (
  <Img src={['/photo.avif', '/photo.jpg', '/photo-small.png']} alt='' />
)
```

When `/photo.avif` fails, `/photo.jpg` is tried next.

A single Source is a Source list of one, so `src='/photo.jpg'` and `src={['/photo.jpg']}` load the same image in the same way. Empty strings are removed from the list.

## Load failures

A **Load failure** is the result when no Source in the Source list loads. An empty Source list is also a Load failure, and nothing is requested.

A missing image, such as the avatar of a user who has none, is an expected result in most apps, so each API has a place for a Load failure: [`Img`](/reference/img/#Img) shows its [Unloader](/learn/img/#the-unloader), and [`useImage`](/reference/use-image/#useImage) throws an [`ImageLoadError`](/reference/image-load-error/#ImageLoadError) for the nearest error boundary.

[The Img component](/learn/img/) builds on Source lists to show an image with a loading state and a replacement for a Load failure.
