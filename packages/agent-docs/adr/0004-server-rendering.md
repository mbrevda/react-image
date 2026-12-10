# The server never loads images

The server cannot load or decode images. For this reason, the server never makes an `Image`.

- On the server, `Img` renders the **Loader** and does not suspend. During hydration, the first browser render also shows the **Loader**. Then the server output and the browser output are the same. After hydration, `Img` starts the load. A check with `useSyncExternalStore` (server value `false`) controls this.
- On the server, `useImage` throws a special error. React sends the nearest Suspense fallback and renders that part again in the browser. In development, React writes one recoverable-error message for this error.
- The package has the `'use client'` directive. React Server Component frameworks can import it.
- A user can put the image in the server output. The **Loader** can be an `<img>` element with the first **Source**.

## Other options

- **Suspend on the server with a promise that never settles:** we do not use this option. This stops streaming until the server timeout.
- **Check `typeof Image` during render:** we do not use this option. The server output and the first browser render are different. This causes a hydration mismatch.
- **Render the first Source as an `<img>` element on the server:** we do not use this option. The **Loader** can do this already, and the user selects it. Also, this option shows a broken image when the first **Source** fails.
