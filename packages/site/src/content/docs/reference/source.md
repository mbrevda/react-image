---
title: Source
description: The Source and SourceFunction types.
---

## `Source`

```tsx collapse={1-2,6-12}
import type {Source as actual, SourceFunction} from 'react-image'

type Source = string | SourceFunction

// The check below fails when this type drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<Source, actual>
```

One URL, or a [`SourceFunction`](#SourceFunction) that resolves to one. An empty string is dropped from a [Source list](/learn/sources/#source-lists).

## `SourceFunction`

```tsx collapse={1-2,6-12}
import type {SourceFunction as actual} from 'react-image'

type SourceFunction = (options: {signal: AbortSignal}) => Promise<string>

// The check below fails when this type drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<SourceFunction, actual>
```

A [function Source](/learn/function-sources/). It receives a `signal` that aborts when the load [stops](/learn/downloads-that-stop/), and returns a promise of a URL that an `<img>` element can show. The function itself is the cache key, so it needs a [stable identity](/learn/function-sources/#function-identity).
