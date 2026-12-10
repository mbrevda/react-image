# Cancel downloads with a watcher count

`Img` and `useImage` share one cache entry for each cache key, which is the **Source list** with the `decode` and `crossOrigin` options. Each key has a watcher count: a mounted `Img` adds 1 to the count of its key, and subtracts 1 when it unmounts or its key changes. A `useImage` read marks the entry as kept, and a kept entry is never cancelled.

When the count stays at 0 for 500 ms, the download stops and the pending entry is removed. After 3 cancels for one key, that key is never cancelled again, which stops a loop of mounts and unmounts from downloading the same image over and over. A completed download is never cancelled.

`useImage` cannot release an entry, because a suspended component runs no effects or cleanup functions, and React can discard a render without telling the component. If a future React version lets a suspended component release an entry, only the `useImage` code changes.

An `Img` adds 1 to the count only when React commits it. React can discard the render of a transition, and a load that such a render started has no watcher and no timer, so it runs to completion.

A cancelled download is not a **Load failure**. The promise of a cancelled entry never rejects, and a component that still waits for it starts a new load.

## Rejected options

- **Cancelling on each unmount, as in pull request #996.** It cancels the entry while a different component still waits for it.
- **A separate hook or scope component for hook users.** It is too difficult to use.
