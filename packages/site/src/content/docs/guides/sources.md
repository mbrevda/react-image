---
title: Sources and Source lists
description: How react-image loads a list of Sources.
sidebar:
  order: 1
---

A **Source** is one URL, or one function that gives a URL. A **Source list** is the Sources in their order.

## Order

The library loads the Sources one at a time, in the order of the list. The first Source that loads is the result. The library does not load the Sources after it.

```tsx
<Img src={['/photo.avif', '/photo.jpg', '/photo-small.png']} alt='' />
```

If `/photo.avif` loads, the library does not load `/photo.jpg` or `/photo-small.png`.

A single Source is the same as a list with one Source. These two elements load the same image, and they use the same cache entry:

```tsx
<Img src='/photo.jpg' alt='' />
<Img src={['/photo.jpg']} alt='' />
```

The library removes empty strings from the list.

## Load failure

A **Load failure** is the result when no Source in the list loads. It is an expected result. It is not a bug.

- `Img` shows the **Unloader**.
- `useImage` throws an [`ImageLoadError`](/reference/image-load-error/).

An empty Source list is a Load failure. The library loads nothing.

## Decode

Normally, the library decodes the image before it shows. Thus, the image does not flash or show in parts. To show the image when it loads, before the browser decodes it, set `decode` to `false`.

```tsx
<Img src='/photo.jpg' alt='' decode={false} />
```

## The cache

The library keeps the result of each load until the page reloads. Two components with the same Source list and the same options use one load.

The cache key is the Source list, `decode` and `crossOrigin`. Thus, `<Img src='/a.jpg' decode={false} />` and `<Img src='/a.jpg' />` are two different loads.

A Load failure also stays in the cache. The library does not try the same Source list again until the page reloads.
