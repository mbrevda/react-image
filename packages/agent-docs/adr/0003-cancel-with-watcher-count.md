# Cancel downloads with a watcher count

`Img` and `useImage` use one cache entry for each cache key. The cache key is the **Source list** with the `decode` and `crossOrigin` options. Each cache key has one watcher count. A mounted `Img` adds 1 to the count of its key. When the `Img` unmounts or its key changes, it subtracts 1. A `useImage` read marks the entry as kept. The library never cancels a kept entry.

When the count is 0 for approximately 500 ms, the download stops and the library removes the pending entry. The library counts the canceled downloads for each cache key. After approximately 3 canceled downloads for one cache key, the library does not cancel that download again. This limit prevents a loop of mounts and unmounts that downloads the same image again and again. The library never cancels a completed download.

`useImage` cannot release an entry. A suspended component does not run effects or cleanup functions. Also, React can discard a render and not tell the component. For these reasons, the library never cancels an entry that the hook reads. If a future React version lets a suspended component release an entry, we will change only the hook part.

An `Img` adds 1 to the count only when React commits it. React can discard the render of a transition and not tell the component. A load that this render started has no watcher and no timer. Thus, the library does not cancel that load. The load continues until it is complete.

A canceled download is not a **Load failure**. The promise of a canceled entry never rejects. A component that continues to wait for it starts a new load.

## Other options

- **Cancel on each unmount (the method of pull request #996):** we do not use this option. This method cancels the entry when a different component continues to wait for it.
- **A separate hook or scope component for hook users:** we do not use this option. It is too difficult for users.
