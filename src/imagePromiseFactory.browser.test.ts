import {expect, test} from 'vite-plus/test'
import imagePromiseFactory from '#src/imagePromiseFactory.ts'
import red from '#src/test-fixtures/red.ts'

const load = imagePromiseFactory({})

test('loads an image', async () => {
  await expect(load(red, new AbortController().signal)).resolves.toBeUndefined()
})

test('a signal that is already aborted rejects with its reason', async () => {
  const reason = new Error('stop')

  await expect(load(red, AbortSignal.abort(reason))).rejects.toBe(reason)
})

test('an abort during the load rejects with its reason', async () => {
  const controller = new AbortController()
  const reason = new Error('stop')

  // The load events of an image come later, so the abort comes first.
  const pending = load(red, controller.signal)
  controller.abort(reason)

  await expect(pending).rejects.toBe(reason)
})
