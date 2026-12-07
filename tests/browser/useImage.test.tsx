import {Suspense} from 'react'
import {expect, test, vi} from 'vite-plus/test'
import {render} from 'vitest-browser-react'
import {type Source, useImage} from '#src/index.ts'
import {ErrorBoundary} from '#tests/fixtures/ErrorBoundary.tsx'
import hideConsoleError from '#tests/fixtures/hideConsoleError.ts'
import red from '#tests/fixtures/red.ts'

// The cache is shared. A different fragment makes a different cache key, and
// the browser loads the same file.
const redSrc = (name: string): string => `${red}#${name}`

function HookImage({srcList}: {srcList: Source[]}): React.JSX.Element {
  const {src} = useImage({srcList})
  return <img src={src} alt='hook' />
}

test('useImage suspends, then returns the first Source that loads', async () => {
  const src = redSrc('suspends')
  const screen = await render(
    <Suspense fallback={<span>loading</span>}>
      <HookImage srcList={['/does-not-exist.png', src]} />
    </Suspense>,
  )

  await expect.element(screen.getByAltText('hook')).toHaveAttribute('src', src)
})

test('useImage returns the URL that a function Source gives', async () => {
  const src = redSrc('function')
  const fromFunction = async (): Promise<string> => src
  const screen = await render(
    <Suspense fallback={<span>loading</span>}>
      <HookImage srcList={[fromFunction]} />
    </Suspense>,
  )

  await expect.element(screen.getByAltText('hook')).toHaveAttribute('src', src)
})

test('useImage throws an ImageLoadError on a Load failure', async () => {
  using _consoleError = hideConsoleError('react-image: no Source loaded')

  const screen = await render(
    <ErrorBoundary>
      <Suspense fallback={<span>loading</span>}>
        <HookImage srcList={['/does-not-exist.png']} />
      </Suspense>
    </ErrorBoundary>,
  )

  await expect
    .element(
      screen.getByText('Something went wrong. react-image: no Source loaded'),
    )
    .toBeVisible()
})

test('useImage warns once when code reads isLoading or error', async () => {
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const reads: unknown[] = []

  function Reader(): null {
    const result = useImage({srcList: redSrc('getters')})
    reads.push(Object.keys(result), {...result})
    reads.push(result.isLoading, result.isLoading, result.error)
    return null
  }

  await render(
    <Suspense fallback={null}>
      <Reader />
    </Suspense>,
  )

  await expect.poll(() => reads.length).toBeGreaterThan(0)
  expect(reads.slice(0, 5)).toStrictEqual([
    ['src'],
    {src: redSrc('getters')},
    false,
    false,
    null,
  ])
  expect(warn.mock.calls.map(([message]) => message)).toStrictEqual([
    'react-image: `isLoading` is deprecated and is always `false`.',
    'react-image: `error` is deprecated and is always `null`.',
  ])
})
