import {Suspense} from 'react'
import {renderToReadableStream, renderToString} from 'react-dom/server'
import {expect, test, vi} from 'vite-plus/test'
import type {SourceFunction} from '#src/cache.ts'
import {Img, useImage} from '#src/index.ts'

function HookImage({load}: {load: SourceFunction}): React.JSX.Element {
  const {src} = useImage({srcList: [load, 'hook.png']})
  return <img src={src} alt='' />
}

test('useImage on the server throws, and React sends the fallback', async () => {
  // Nothing calls the function Source on the server.
  const load = vi.fn(async () => 'a.png')
  const errors: unknown[] = []

  const stream = await renderToReadableStream(
    <Suspense fallback={<span>loading</span>}>
      <HookImage load={load} />
    </Suspense>,
    {
      onError: (error) => {
        errors.push(error)
      },
    },
  )
  await stream.allReady
  const html = await new Response(stream).text()

  expect(html).toContain('loading')
  expect(html).not.toContain('<img')
  expect(load).not.toHaveBeenCalled()
  // The error is the server error, not a suspended promise.
  expect(errors).toHaveLength(1)
  expect(String(errors[0])).toContain('images load only in the browser')
})

test('img with useSuspense on the server sends the Suspense fallback', async () => {
  const load = vi.fn(async () => 'a.png')
  const errors: unknown[] = []

  const stream = await renderToReadableStream(
    <Suspense fallback={<span>loading</span>}>
      <Img src={[load, 'img.png']} alt='' useSuspense />
    </Suspense>,
    {
      onError: (error) => {
        errors.push(error)
      },
    },
  )
  await stream.allReady
  const html = await new Response(stream).text()

  expect(html).toContain('loading')
  expect(html).not.toContain('<img')
  expect(load).not.toHaveBeenCalled()
  expect(String(errors[0])).toContain('images load only in the browser')
})

test('img on the server renders the Loader and starts no load', () => {
  const load = vi.fn(async () => 'a.png')

  const html = renderToString(
    <Img src={[load, 'img.png']} alt='' loader={<span>loading</span>} />,
  )

  expect(html).toBe('<span>loading</span>')
  expect(load).not.toHaveBeenCalled()
})
