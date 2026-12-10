---
title: ImageLoadError
description: The error that useImage throws on a Load failure.
---

## `ImageLoadError`

```tsx collapse={1-2,8-14}
import {ImageLoadError as actual} from 'react-image'

declare class ImageLoadError extends AggregateError {
  readonly errors: unknown[]
  constructor(errors: unknown[])
}

// The check below fails when this signature drifts from the export.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

true satisfies Equals<typeof ImageLoadError, typeof actual>
```

The error that [`useImage`](/reference/use-image/#useImage) throws on a [Load failure](/learn/sources/#load-failures). `errors` holds the failure of each Source, in Source list order, and `name` is `ImageLoadError`.

| Source list | `errors`             | `message`                               |
| ----------- | -------------------- | --------------------------------------- |
| Empty       | `[]`                 | `react-image: the Source list is empty` |
| Not empty   | One entry per Source | `react-image: no Source loaded`         |

[`Img`](/reference/img/#Img) never throws it, and shows the Unloader instead.
