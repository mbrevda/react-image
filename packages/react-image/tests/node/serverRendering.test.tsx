import assert from 'node:assert/strict'
import {mock, test} from 'node:test'
import {Suspense} from 'react'
import {renderToReadableStream, renderToString} from 'react-dom/server'
import type {SourceFunction} from '#src/cache.ts'
import {Img, useImage} from '#src/index.ts'

function HookImage({load}: {load: SourceFunction}): React.JSX.Element {
  const {src} = useImage({srcList: [load, 'hook.png']})
  return <img src={src} alt='' />
}

test('useImage on the server throws, and React sends the fallback', async () => {
  // Nothing calls the function Source on the server.
  const load = mock.fn(async () => 'a.png')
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

  assert.match(html, /loading/u)
  assert.doesNotMatch(html, /<img/u)
  assert.equal(load.mock.callCount(), 0)
  // The error is the server error, not a suspended promise.
  assert.equal(errors.length, 1)
  assert.match(String(errors[0]), /images load only in the browser/u)
})

test('img on the server renders the Loader and starts no load', () => {
  const load = mock.fn(async () => 'a.png')

  const html = renderToString(
    <Img src={[load, 'img.png']} alt='' loader={<span>loading</span>} />,
  )

  assert.equal(html, '<span>loading</span>')
  assert.equal(load.mock.callCount(), 0)
})
