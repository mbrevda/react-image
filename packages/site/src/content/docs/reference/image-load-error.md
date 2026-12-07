---
title: ImageLoadError
description: The error that useImage throws on a Load failure.
sidebar:
  order: 3
---

```ts
import {ImageLoadError} from 'react-image'
```

`useImage` throws an `ImageLoadError` when no Source loads. `Img` does not throw it. `Img` shows the Unloader.

`ImageLoadError` extends `AggregateError`.

| Property  | Description                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `name`    | `'ImageLoadError'`                                                                                    |
| `errors`  | The error of each Source, in the order of the Source list. It is empty when the Source list is empty. |
| `message` | `'react-image: no Source loaded'`, or `'react-image: the Source list is empty'`.                      |

## Example

```tsx
import {ImageLoadError} from 'react-image'

function Fallback({error}: {error: unknown}) {
  if (error instanceof ImageLoadError) return <span>No photo</span>
  throw error
}
```
