import {expect, test, vi} from 'vite-plus/test'
import type {markRead, trackLoad} from '#src/warnUnstableSource.ts'

// Each test gets a new copy of the module, because the module keeps state.
async function freshModule(): Promise<{
  markRead: typeof markRead
  trackLoad: typeof trackLoad
}> {
  vi.resetModules()
  return import('#src/warnUnstableSource.ts')
}

// Makes a new function with the same code each time, as a render does.
const makeSource = (): (() => Promise<string>) => async () => 'a.png'

test('a loop of unread loads with new functions warns one time', async () => {
  const {trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad(['first.png', makeSource()], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  expect(warn).toHaveBeenCalledOnce()
  expect(String(warn.mock.calls[0])).toContain('changes on each render')
})

test('loads that start at the same time do not warn', async () => {
  const {trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  // A load that never settles.
  // oxlint-disable-next-line promise/avoid-new
  const pending = new Promise(() => {})

  for (let index = 0; index < 10; index += 1) trackLoad([makeSource()], pending)

  expect(warn).not.toHaveBeenCalled()
})

test('loads that a component reads do not warn', async () => {
  const {markRead, trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([makeSource()], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
    markRead(load)
  }

  expect(warn).not.toHaveBeenCalled()
})

test('the same function with a different URL does not warn', async () => {
  const {trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const source = makeSource()

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([source, `fallback-${loop}.png`], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  expect(warn).not.toHaveBeenCalled()
})

test('loops with long gaps between them do not warn', async () => {
  const {trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  let now = 0
  using _now = vi.spyOn(Date, 'now').mockImplementation(() => now)

  // Each round has one loop. The next round starts much later.
  for (let round = 0; round < 6; round += 1) {
    now += 60_000
    for (let loop = 0; loop < 2; loop += 1) {
      const load = Promise.resolve()
      trackLoad([makeSource()], load)
      // oxlint-disable-next-line no-await-in-loop
      await load
    }
  }

  expect(warn).not.toHaveBeenCalled()
})

test('bound functions do not warn', async () => {
  const {trackLoad} = await freshModule()
  using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([makeSource().bind(undefined)], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  expect(warn).not.toHaveBeenCalled()
})
