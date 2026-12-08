import {startTransition, useState} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {expect, test, vi} from 'vite-plus/test'
import {page} from 'vite-plus/test/browser'
import {render} from 'vitest-browser-react'
import {Img} from '#src/index.ts'
import {ErrorBoundary} from '#tests/fixtures/ErrorBoundary.tsx'
import hideConsoleError from '#tests/fixtures/hideConsoleError.ts'
import red from '#tests/fixtures/red.ts'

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
      container={(children) => <figure>{children}</figure>}
    />,
  )

  await expect.element(screen.getByText('failed')).toBeVisible()

  // The container wraps only the loaded image.
  expect(screen.getByRole('figure').query()).toBeNull()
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

test('img gives crossOrigin and ref to the <img>', async () => {
  const refs: unknown[] = []

  const screen = await render(
    <Img
      src={`${red}#cross-origin`}
      alt='cors'
      crossOrigin=''
      ref={(element) => {
        refs.push(element)
      }}
    />,
  )

  const image = screen.getByAltText('cors')

  await expect.element(image).toHaveAttribute('crossorigin', '')
  expect(refs).toStrictEqual([image.element()])
})

test('img puts the loaded image in the container', async () => {
  const screen = await render(
    <Img
      src={`${red}#container`}
      alt='contained'
      container={(children) => <figure>{children}</figure>}
    />,
  )

  await expect
    .element(screen.getByRole('figure').getByAltText('contained'))
    .toBeVisible()
})

test('img shows the Unloader and does not use the error boundary', async () => {
  using consoleError = vi.spyOn(console, 'error')

  const screen = await render(
    <ErrorBoundary onError={<span>caught</span>}>
      <Img src='/does-not-exist-3.png' alt='' unloader={<span>failed</span>} />
    </ErrorBoundary>,
  )

  await expect.element(screen.getByText('failed')).toBeVisible()
  expect(consoleError).not.toHaveBeenCalled()
})

test('img shows the Loader when a new Source loads in a transition', async () => {
  let finish: (url: string) => void = () => undefined
  // oxlint-disable-next-line promise/avoid-new -- a load that the test ends
  const newUrl = new Promise<string>((resolve) => {
    finish = resolve
  })
  const slow = async (): Promise<string> => newUrl
  let changeSrc: () => void = () => undefined

  function Gallery(): React.JSX.Element {
    const [gallerySrc, setGallerySrc] = useState<
      string | (() => Promise<string>)
    >(`${red}#old`)
    changeSrc = (): void => setGallerySrc(() => slow)
    return <Img src={gallerySrc} alt='gallery' loader={<span>loading</span>} />
  }

  const screen = await render(<Gallery />)

  await expect
    .element(screen.getByAltText('gallery'))
    .toHaveAttribute('src', `${red}#old`)

  startTransition(() => changeSrc())

  // A transition does not keep the old image. The Loader shows.
  await expect.element(screen.getByText('loading')).toBeVisible()

  finish(`${red}#new`)

  await expect
    .element(screen.getByAltText('gallery'))
    .toHaveAttribute('src', `${red}#new`)
  expect(screen.getByText('loading').query()).toBeNull()
})

test('img warns once when each commit has a new function Source', async () => {
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  let rerender: () => void = () => undefined

  function Unstable(): React.JSX.Element {
    const [count, setCount] = useState(0)
    rerender = (): void => setCount((value) => value + 1)
    // A new function at each render. This is the error that the warning finds.
    const inline = async (): Promise<string> => `${red}#unstable`
    return <Img src={inline} alt={`unstable ${count}`} />
  }

  await render(<Unstable />)
  // Four commits after the first, each with a new function.
  for (const step of [1, 2, 3, 4]) {
    rerender()

    // oxlint-disable-next-line eslint/no-await-in-loop -- one commit at a time
    await expect.element(page.getByAltText(`unstable ${step}`)).toBeVisible()
  }

  expect(warn).toHaveBeenCalledOnce()
  expect(warn.mock.calls[0]?.[0]).toMatch(/function Source changes/u)
})

test('img shows the Loader when a new Source loads with no transition', async () => {
  let finish: (url: string) => void = () => undefined
  // oxlint-disable-next-line promise/avoid-new -- a load that the test ends
  const newUrl = new Promise<string>((resolve) => {
    finish = resolve
  })
  const slow = async (): Promise<string> => newUrl
  let changeSrc: () => void = () => undefined

  function Gallery(): React.JSX.Element {
    const [gallerySrc, setGallerySrc] = useState<
      string | (() => Promise<string>)
    >(`${red}#before`)
    changeSrc = (): void => setGallerySrc(() => slow)
    return <Img src={gallerySrc} alt='gallery' loader={<span>loading</span>} />
  }

  const screen = await render(<Gallery />)

  await expect
    .element(screen.getByAltText('gallery'))
    .toHaveAttribute('src', `${red}#before`)

  changeSrc()

  // While the new Source loads, the Loader shows.
  await expect.element(screen.getByText('loading')).toBeVisible()

  finish(`${red}#after`)

  await expect
    .element(screen.getByAltText('gallery'))
    .toHaveAttribute('src', `${red}#after`)
})

test('img uses crossOrigin in the cache key', async () => {
  const counted = vi.fn(async (): Promise<string> => `${red}#cors-key`)

  const screen = await render(
    <>
      <Img src={counted} alt='empty' crossOrigin='' />
      <Img src={counted} alt='anonymous' crossOrigin='anonymous' />
    </>,
  )

  await expect.element(screen.getByAltText('anonymous')).toBeVisible()

  // `""` and "anonymous" are the same. The function runs one time.
  expect(counted).toHaveBeenCalledOnce()

  await screen.rerender(
    <>
      <Img src={counted} alt='empty' crossOrigin='' />
      <Img src={counted} alt='anonymous' crossOrigin='anonymous' />
      <Img src={counted} alt='none' />
    </>,
  )

  await expect.element(screen.getByAltText('none')).toBeVisible()

  // A load with no crossOrigin is a different load.
  expect(counted).toHaveBeenCalledTimes(2)
})

test('img does not catch an error from the container', async () => {
  using _consoleError = hideConsoleError('container error')

  function throwError(): never {
    throw new Error('container error')
  }

  const screen = await render(
    <ErrorBoundary onError={<span>caught</span>}>
      <Img src={`${red}#throws`} alt='' container={throwError} />
    </ErrorBoundary>,
  )

  await expect.element(screen.getByText('caught')).toBeVisible()
})

test('img cancels a pending load after it unmounts', async () => {
  const signals: AbortSignal[] = []
  // A function Source that waits until its signal aborts.
  const waiting = async ({signal}: {signal: AbortSignal}): Promise<string> => {
    signals.push(signal)
    // oxlint-disable-next-line promise/avoid-new -- a load that waits
    return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  }

  const screen = await render(
    <Img src={waiting} alt='' loader={<span>loading</span>} />,
  )

  // The load starts after the first commit in the browser.
  await expect.poll(() => signals.length).toBe(1)

  await screen.unmount()

  await expect.poll(() => signals[0]?.aborted, {timeout: 2000}).toBe(true)
})
