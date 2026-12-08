import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {
  CommitHistory,
  checkCommit,
  markRead,
  trackLoad,
} from '#src/warnUnstableSource.ts'

let copy = 0

// Each test gets a new copy of the module, because the module keeps state. A
// different query in the URL makes a new copy.
async function freshModule(): Promise<{
  checkCommit: typeof checkCommit
  markRead: typeof markRead
  trackLoad: typeof trackLoad
}> {
  copy += 1
  const moduleUrl = new URL('../../src/warnUnstableSource.ts', import.meta.url)
  moduleUrl.search = String(copy)
  return import(moduleUrl.href)
}

// Makes a new function with the same code each time, as a render does.
const makeSource = (): (() => Promise<string>) => async () => 'a.png'

test('a loop of unread loads with new functions warns one time', async (t) => {
  const {trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad(['first.png', makeSource()], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  assert.equal(warn.mock.callCount(), 1)
  assert.match(String(warn.mock.calls[0]?.arguments), /changes on each render/u)
})

test('loads that start at the same time do not warn', async (t) => {
  const {trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  // A load that never settles.
  // oxlint-disable-next-line promise/avoid-new
  const pending = new Promise(() => {})

  for (let index = 0; index < 10; index += 1) trackLoad([makeSource()], pending)

  assert.equal(warn.mock.callCount(), 0)
})

test('loads that a component reads do not warn', async (t) => {
  const {markRead, trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([makeSource()], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
    markRead(load)
  }

  assert.equal(warn.mock.callCount(), 0)
})

test('the same function with a different URL does not warn', async (t) => {
  const {trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  const source = makeSource()

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([source, `fallback-${loop}.png`], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  assert.equal(warn.mock.callCount(), 0)
})

test('loops with long gaps between them do not warn', async (t) => {
  const {trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  let now = 0
  t.mock.method(Date, 'now', () => now)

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

  assert.equal(warn.mock.callCount(), 0)
})

test('bound functions do not warn', async (t) => {
  const {trackLoad} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})

  for (let loop = 0; loop < 6; loop += 1) {
    const load = Promise.resolve()
    trackLoad([makeSource().bind(undefined)], load)
    // oxlint-disable-next-line no-await-in-loop
    await load
  }

  assert.equal(warn.mock.callCount(), 0)
})

const newHistory = (): CommitHistory => ({changedAt: 0, count: 0, sources: []})

test('fast commits with new functions warn one time', async (t) => {
  const {checkCommit} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  const history = newHistory()

  for (let commit = 0; commit < 6; commit += 1) {
    checkCommit(history, [makeSource()])
  }

  assert.equal(warn.mock.callCount(), 1)
  assert.deepEqual(history.sources, [])
})

test('a commit with the same function resets the count', async (t) => {
  const {checkCommit} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  const history = newHistory()

  for (let commit = 0; commit < 6; commit += 1) {
    const source = makeSource()
    checkCommit(history, [source])
    checkCommit(history, [source])
  }

  assert.equal(warn.mock.callCount(), 0)
})

test('slow commits with new functions do not warn', async (t) => {
  const {checkCommit} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  let now = 0
  t.mock.method(Date, 'now', () => now)
  const history = newHistory()

  // For example, `useCallback` with a new id each few seconds.
  for (let commit = 0; commit < 6; commit += 1) {
    checkCommit(history, [makeSource()])
    now += 5000
  }

  assert.equal(warn.mock.callCount(), 0)
})

test('commits with bound functions do not warn', async (t) => {
  const {checkCommit} = await freshModule()
  const warn = t.mock.method(console, 'warn', () => {})
  const history = newHistory()

  for (let commit = 0; commit < 6; commit += 1) {
    checkCommit(history, [makeSource().bind(undefined)])
  }

  assert.equal(warn.mock.callCount(), 0)
})
