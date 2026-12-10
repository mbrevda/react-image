# `Img` shows the Unloader without a throw, and `useImage` uses Suspense only

`Img` contains its own Suspense boundary, so it works with no setup. `Img` never throws on a **Load failure**, which is an expected result. It reads a result that never rejects and shows the **Unloader**.

`useImage` suspends while the **Source list** loads and throws an `ImageLoadError` on a **Load failure**, because the hook has no **Unloader** to show. The `useSuspense` option is removed from `Img` and from `useImage`.

`Img` and `useImage` read the same cache entry for the same **Source list** and load options.

## Rejected options

- **An error boundary in `Img`.** React 19 logs one `console.error` message for each error that a boundary catches. In frameworks such as Next.js, these messages often cannot be filtered, and the development overlay shows them, so the **Load failure** of one image would look like an app error.
- **Keeping the mode without Suspense.** That mode needs state updates from promise callbacks, which are not safe during concurrent rendering.

## Consequences

- The Suspense boundary in `Img` is keyed by the **Source list**, so a change of `src` shows the **Loader**, even inside `startTransition`, as in version 4. The old image stays on screen when it is used as the **Loader**.
- `Img` does not catch errors from the `loader`, `unloader`, and `container` props. They reach the nearest error boundary of the app.
