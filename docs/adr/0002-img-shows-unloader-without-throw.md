# `Img` shows the Unloader without a throw, and `useImage` uses Suspense only

`Img` contains a Suspense boundary. You can use `Img` with no setup. A **Load failure** is a normal result. It is not a bug. When a **Load failure** occurs, `Img` does not throw. `Img` reads a result that never rejects, and then it shows the **Unloader**.

`useImage` uses Suspense only. It suspends during the load of the **Source list**. When a **Load failure** occurs, it throws an `ImageLoadError`, because the hook has no **Unloader** to show. We remove the `useSuspense` option from `Img` and from `useImage`.

`Img` and `useImage` read the same cache entry for the same **Source list** and load options.

## Other options

- **An error boundary in `Img`:** we do not use this option. React 19 writes one `console.error` message for each error that a boundary catches. In frameworks, for example Next.js, the user frequently cannot filter these messages, and the development overlay shows them. The **Load failure** of one image must not look like an application error.
- **Keep the mode without Suspense:** we do not use this option. This mode needs state updates from promise callbacks. These updates are not safe during concurrent rendering.

## Consequences

- The Suspense boundary in `Img` has a `key` from the **Source list**. When `src` changes, `Img` shows the **Loader**, also in `startTransition`, as in version 4. To keep the old image on the screen, use the old image as the **Loader**.
- `Img` does not catch errors from user code (`loader`, `unloader`, `container`). These errors go to the error boundary of the user.
