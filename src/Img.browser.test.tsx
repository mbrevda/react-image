import {Suspense} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {expect, test, vi} from 'vite-plus/test'
import {page} from 'vite-plus/test/browser'
import {render} from 'vitest-browser-react'
import {ErrorBoundary} from '#dev/ErrorBoundary.tsx'
import {Img} from '#src/index.ts'
import red from '#src/test-fixtures/red.ts'

test('img shows the image after it loads', async () => {
  const screen = await render(
    <Img src={red} alt='red square' loader={<span>loading</span>} />,
  )
  const image = screen.getByAltText('red square')

  await expect.element(image).toBeVisible()
  // A broken image can also show its alt text. Its width is 0.
  await expect.element(image).toHaveProperty('naturalWidth', 10)
})

test('img shows the Unloader when no Source loads', async () => {
  const screen = await render(
    <Img
      src={['/does-not-exist.png']}
      alt='missing'
      unloader={<span>failed</span>}
    />,
  )

  await expect.element(screen.getByText('failed')).toBeVisible()
})

test('img with useSuspense sends a Load failure to the error boundary', async () => {
  // React writes the caught error to the console. It is expected.
  using _consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

  const screen = await render(
    <ErrorBoundary onError={<span>caught</span>}>
      <Suspense fallback={<span>loading</span>}>
        <Img src='/does-not-exist-2.png' alt='' useSuspense />
      </Suspense>
    </ErrorBoundary>,
  )

  await expect.element(screen.getByText('caught')).toBeVisible()
})

test('img hydrates the server output with no mismatch', async () => {
  const src = `${red}#hydrate`
  const element = <Img src={src} alt='hydrated' loader={<span>loading</span>} />
  const root = document.createElement('div')
  root.innerHTML = renderToString(element)
  document.body.append(root)
  const errors: unknown[] = []

  const reactRoot = hydrateRoot(root, element, {
    onRecoverableError: (error) => errors.push(error),
  })

  try {
    await expect.element(page.getByAltText('hydrated')).toBeVisible()
    expect(errors).toStrictEqual([])
  } finally {
    reactRoot.unmount()
    root.remove()
  }
})

test('img shows the URL that a function Source gives', async () => {
  // Load with `fetch`, for example to send a header. Then show a blob URL.
  async function fetchBlob({signal}: {signal: AbortSignal}): Promise<string> {
    const response = await fetch(red, {signal})
    return URL.createObjectURL(await response.blob())
  }

  const screen = await render(
    <Img src={fetchBlob} alt='blob' loader={<span>loading</span>} />,
  )

  await expect
    .element(screen.getByAltText('blob'))
    .toHaveAttribute('src', expect.stringMatching(/^blob:/u))
})
