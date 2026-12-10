# The server never loads images

The server cannot load or decode images, so it never creates an `Image`.

- On the server, `Img` renders the **Loader** and does not suspend. The first browser render during hydration also shows the **Loader**, so the server and browser output match, and the load starts after hydration. A `useSyncExternalStore` check, with a server value of `false`, separates the server and hydration renders from later renders.
- On the server, `useImage` throws a `ServerRenderError`, so React sends the nearest Suspense fallback and renders that part again in the browser. In development, React logs one recoverable-error message for it.
- The package has the `'use client'` directive, so React Server Component frameworks can import it.
- An app can put the image in the server output with a **Loader** that is an `<img>` element with the first **Source** as its `src`.

## Rejected options

- **Suspending on the server with a promise that never settles.** It stops streaming until the server timeout.
- **Checking `typeof Image` during render.** The server output and the first browser render differ, which causes a hydration mismatch.
- **Rendering the first Source as an `<img>` element on the server.** A **Loader** already does this when the app chooses it, and this option shows a broken image when the first **Source** fails.
