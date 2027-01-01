import assert from 'node:assert/strict'
import {type TestContext, describe, mock, test} from 'node:test'
import {setImmediate, setTimeout as sleep} from 'node:timers/promises'
import {
  CANCEL_DELAY_MS,
  type Load,
  MAX_CACHE_ENTRIES,
  MAX_CANCEL_COUNT_KEYS,
  cacheKey,
  getEntry,
  normalizeSources,
  removeFunctionEntries,
  watch,
} from '#src/cache.ts'
import ImageLoadError from '#src/imageLoadError.ts'

const options = {crossOrigin: undefined, decode: true}
let counter = 0
// Each test uses its own URLs, because the cache is shared.
const url = (name: string): string => {
  counter += 1
  return `${name}-${counter}.png`
}

// The URLs that a mock Load got, in order.
const loadedUrls = (load: ReturnType<typeof mock.fn<Load>>): string[] =>
  load.mock.calls.map((call) => call.arguments[0])

describe('normalizeSources', () => {
  test('a string, a list and a list with empty Sources are the same', () => {
    assert.deepEqual(normalizeSources('a.jpg'), ['a.jpg'])
    assert.deepEqual(normalizeSources(['a.jpg']), ['a.jpg'])
    assert.deepEqual(normalizeSources(['', 'a.jpg']), ['a.jpg'])
  })

  test('keeps function Sources', () => {
    const source = async (): Promise<string> => 'a.jpg'

    assert.deepEqual(normalizeSources(['', source]), [source])
    assert.deepEqual(normalizeSources(source), [source])
  })

  test('removes values that are not Sources', () => {
    assert.deepEqual(normalizeSources(undefined), [])
    assert.deepEqual(normalizeSources(null), [])
  })
})

describe('cacheKey', () => {
  test('lists with the same joined text have different keys', () => {
    assert.notEqual(
      cacheKey(['ab', 'c'], options),
      cacheKey(['a', 'bc'], options),
    )
  })

  test('decode changes the key', () => {
    assert.notEqual(
      cacheKey(['a'], {...options, decode: false}),
      cacheKey(['a'], options),
    )
  })

  test('crossOrigin changes the key, and "" is the same as "anonymous"', () => {
    const anonymous = cacheKey(['a'], {...options, crossOrigin: 'anonymous'})

    assert.equal(cacheKey(['a'], {...options, crossOrigin: ''}), anonymous)
    assert.notEqual(cacheKey(['a'], options), anonymous)
    assert.notEqual(
      cacheKey(['a'], {...options, crossOrigin: 'use-credentials'}),
      anonymous,
    )
  })
})

describe('cacheKey with function Sources', () => {
  test('the identity of the function is the key', () => {
    const first = async (): Promise<string> => 'a.png'
    const second = async (): Promise<string> => 'a.png'

    assert.equal(cacheKey([first], options), cacheKey([first], options))
    assert.notEqual(cacheKey([first], options), cacheKey([second], options))
  })

  test('a function Source and a URL never have the same key', () => {
    const source = async (): Promise<string> => 'a.png'
    const key = cacheKey([source], options)
    const [[id]] = JSON.parse(key) as [[number]]

    assert.notEqual(cacheKey([String(id)], options), key)
  })

  test('the entries of a collected function Source are removed', async () => {
    const source = async (): Promise<string> => 'a.png'
    const load: Load = async () => {}
    const entry = getEntry([source], options, load)
    await entry.promise
    const [[id]] = JSON.parse(cacheKey([source], options)) as [[number]]

    // The garbage collector calls this after it removes the function.
    removeFunctionEntries(id)

    assert.notEqual(getEntry([source], options, load), entry)
  })
})

describe('getEntry', () => {
  test('gives the same entry for the same key and loads only once', async () => {
    const src = url('same')
    const load = mock.fn<Load>(async () => {})
    const first = getEntry([src], options, load)
    const second = getEntry([src], options, load)

    assert.equal(second, first)
    assert.deepEqual(await first.promise, {src, status: 'loaded'})
    assert.deepEqual(first.result, {src, status: 'loaded'})
    assert.equal(load.mock.callCount(), 1)
  })

  test('tries the Sources in order and gives the first that loads', async () => {
    const broken = url('broken')
    const good = url('good')
    const other = url('other')
    const load = mock.fn<Load>(async (src) => {
      if (src === broken) throw new Error('404')
    })

    const entry = getEntry([broken, good, other], options, load)

    assert.deepEqual(await entry.promise, {src: good, status: 'loaded'})
    assert.deepEqual(loadedUrls(load), [broken, good])
  })

  test('a Load failure resolves with each error, and never rejects', async () => {
    const first = new Error('first')
    const second = new Error('second')
    const errors = [first, second]
    const load = mock.fn<Load>(async () => {
      throw errors.shift()
    })

    const entry = getEntry([url('a'), url('b')], options, load)
    const result = await entry.promise

    assert.equal(result.status, 'failed')
    assert.ok(result.status === 'failed')
    assert.ok(result.error instanceof ImageLoadError)
    assert.deepEqual(result.error.errors, [first, second])
  })

  test('an empty Source list fails immediately and loads nothing', () => {
    const load = mock.fn<Load>(async () => {})

    const entry = getEntry([], {...options, decode: false}, load)

    assert.equal(entry.result?.status, 'failed')
    assert.equal(load.mock.callCount(), 0)
  })

  test('a function Source gives the URL that loads', async () => {
    const load = mock.fn<Load>(async () => {})
    const source = mock.fn(
      async (_options: {signal: AbortSignal}) => 'blob:image',
    )

    const entry = getEntry([source], options, load)

    assert.deepEqual(await entry.promise, {src: 'blob:image', status: 'loaded'})
    assert.deepEqual(loadedUrls(load), ['blob:image'])
    assert.deepEqual(source.mock.calls[0]?.arguments, [
      {signal: entry.controller.signal},
    ])
  })

  test('a function Source that rejects goes to the next Source', async () => {
    const load = mock.fn<Load>(async () => {})
    const error = new Error('401')
    const failing = async (): Promise<string> => {
      throw error
    }
    const good = url('after-function')

    const entry = getEntry([failing, good], options, load)
    const result = await entry.promise

    assert.deepEqual(result, {src: good, status: 'loaded'})
    assert.deepEqual(loadedUrls(load), [good])
  })

  test('a broken URL goes to a function Source, and each error is kept', async () => {
    const broken = url('broken-before-function')
    const urlError = new Error('404')
    const functionError = new Error('401')
    const load = mock.fn<Load>(async (src) => {
      if (src === broken || src === 'blob:broken') throw urlError
    })
    const toBrokenBlob = async (): Promise<string> => 'blob:broken'
    const failing = async (): Promise<string> => {
      throw functionError
    }

    const result = await getEntry(
      [broken, toBrokenBlob, failing],
      options,
      load,
    ).promise

    assert.ok(result.status === 'failed')
    assert.deepEqual(result.error.errors, [urlError, urlError, functionError])
    assert.deepEqual(loadedUrls(load), [broken, 'blob:broken'])
  })

  test('a function Source that gives no URL is a failure', async () => {
    const load = mock.fn<Load>(async () => {})
    const empty = async (): Promise<string> => ''
    // A function Source that is not typed correctly.
    const nothing = (async () => undefined) as unknown as () => Promise<string>

    const result = await getEntry([empty, nothing], options, load).promise
    const typeError = new TypeError(
      'react-image: a function Source must resolve to a URL',
    )

    assert.ok(result.status === 'failed')
    assert.deepEqual(result.error.errors, [typeError, typeError])
    assert.equal(load.mock.callCount(), 0)
  })

  test('result is undefined while the load is pending', () => {
    const entry = getEntry(
      [url('pending')],
      options,
      // A load that never settles.
      // oxlint-disable-next-line promise/avoid-new
      () => new Promise(() => {}),
    )

    assert.equal(entry.result, undefined)
  })

  test('a settled entry promise has the fields that use() reads', async () => {
    // With these fields, `use()` gives the value in each render after the
    // load, and does not suspend again.
    const src = url('fields')
    const entry = getEntry([src], options, async () => {})

    assert.ok(!('status' in entry.promise))

    await entry.promise

    assert.equal(Reflect.get(entry.promise, 'status'), 'fulfilled')
    assert.deepEqual(Reflect.get(entry.promise, 'value'), {
      src,
      status: 'loaded',
    })

    const empty = getEntry([], options, async () => {}).promise

    assert.equal(Reflect.get(empty, 'status'), 'fulfilled')
    assert.equal(Reflect.get(empty, 'value')?.status, 'failed')
  })
})

describe('cache size', () => {
  // Settles the entry of each of `count` new URLs. The count is twice the
  // limit, so that each entry of the tests before this one is also older than
  // the limit, whatever their number.
  // One image after another: it loads, a render takes its result, and the next
  // one loads. `read` stands for that render, which `useLoadResult` does in
  // the library. The order matters, because `trimCache` runs in each settle
  // handler. A test that asks for `false` gets entries that no render took, as
  // a component that unmounts during its load leaves behind.
  const fillCache = async (count: number, read = true): Promise<void> => {
    const load = mock.fn<Load>(async () => {})
    for (let index = 0; index < count; index += 1) {
      const entry = getEntry([url('filler')], options, load)
      // oxlint-disable-next-line eslint/no-await-in-loop -- one image at a time
      await entry.promise
      if (read) entry.read = true
    }
  }

  test('removes the oldest settled entry that nothing needs', async () => {
    const src = url('oldest')
    const load = mock.fn<Load>(async () => {})
    const entry = getEntry([src], options, load)
    await entry.promise
    entry.read = true

    await fillCache(MAX_CACHE_ENTRIES * 2)

    // The entry is gone, so the same Source list loads again.
    await getEntry([src], options, load).promise
    assert.equal(load.mock.callCount(), 2)
  })

  test('keeps a pending load, and an entry with a watcher', async () => {
    const pending = url('pending')
    const watched = url('watched')
    // A load that does not settle during the test, so its entry stays pending.
    const never = mock.fn<Load>(async (_url, signal) => {
      await sleep(60_000, undefined, {signal})
    })
    const load = mock.fn<Load>(async () => {})
    const pendingEntry = getEntry([pending], options, never)
    const watchedEntry = getEntry([watched], options, load)
    const unwatch = watch(cacheKey([watched], options))
    await watchedEntry.promise

    await fillCache(MAX_CACHE_ENTRIES * 2)

    assert.equal(getEntry([pending], options, never), pendingEntry)
    assert.equal(getEntry([watched], options, load), watchedEntry)
    // Neither Source list loaded again.
    assert.equal(never.mock.callCount(), 1)
    assert.equal(load.mock.callCount(), 1)
    unwatch()
    // Lets the pending load end, so the test leaves no timer behind.
    pendingEntry.controller.abort()
    await pendingEntry.promise
  })

  test('keeps a settled entry whose result no render has taken', async () => {
    const src = url('unread')
    const load = mock.fn<Load>(async () => {})
    const entry = getEntry([src], options, load)
    await entry.promise

    await fillCache(MAX_CACHE_ENTRIES * 2)

    // A component suspended on the promise reads the cache again when React
    // renders it after the load, so the entry waits for that render.
    assert.equal(getEntry([src], options, load), entry)
    assert.equal(load.mock.callCount(), 1)
  })

  test('removes a settled entry that no render took, when nothing else can go', async () => {
    const src = url('unread-last')
    const load = mock.fn<Load>(async () => {})
    const entry = getEntry([src], options, load)
    await entry.promise

    // A component that unmounts during its load leaves an entry that settles
    // and that no render takes. The cache stays at its size all the same.
    await fillCache(MAX_CACHE_ENTRIES * 2, false)

    // The entry is gone, so the same Source list loads again.
    await getEntry([src], options, load).promise
    assert.equal(load.mock.callCount(), 2)
  })

  test('removes a settled entry that `useImage` keeps', async () => {
    const src = url('kept')
    const load = mock.fn<Load>(async () => {})
    const entry = getEntry([src], options, load)
    entry.kept = true
    await entry.promise
    entry.read = true

    await fillCache(MAX_CACHE_ENTRIES * 2)

    // `use()` reads the value from the promise the component holds, so the
    // settled entry is removed and a later read loads again.
    await getEntry([src], options, load).promise
    assert.equal(load.mock.callCount(), 2)
  })
})

describe('cancel', () => {
  // A load that never settles until its signal aborts.
  const pendingLoad: Load = async (_src, signal) =>
    // oxlint-disable-next-line promise/avoid-new -- a load that waits
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })

  // The test context restores the timers after the test.
  const fakeTimers = (t: TestContext): {tick: (ms: number) => void} => {
    t.mock.timers.enable({apis: ['setTimeout']})
    return {tick: (ms) => t.mock.timers.tick(ms)}
  }

  test('cancels a pending load after the last watcher stops', async (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('cancel')]
    const entry = getEntry(sources, options, pendingLoad)
    const unwatch = watch(cacheKey(sources, options))

    unwatch()
    tick(CANCEL_DELAY_MS - 1)

    assert.equal(entry.controller.signal.aborted, false)

    tick(1)

    assert.equal(entry.controller.signal.aborted, true)
    assert.deepEqual(await entry.promise, {status: 'cancelled'})
    assert.equal(entry.result, undefined)
    // A cancelled entry is removed. The next read starts a new load.
    assert.notEqual(getEntry(sources, options, pendingLoad), entry)
  })

  test('a new watcher in the delay keeps the load', (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('remount')]
    const key = cacheKey(sources, options)
    const entry = getEntry(sources, options, pendingLoad)

    watch(key)()
    const unwatchAgain = watch(key)
    tick(CANCEL_DELAY_MS)

    assert.equal(entry.controller.signal.aborted, false)

    unwatchAgain()
  })

  test('never cancels a kept load or a load that ended', async (t) => {
    const {tick} = fakeTimers(t)
    const keptSources = [url('kept')]
    const kept = getEntry(keptSources, options, pendingLoad)
    kept.kept = true
    const doneSources = [url('done')]
    const done = getEntry(doneSources, options, async () => {})
    await done.promise

    watch(cacheKey(keptSources, options))()
    watch(cacheKey(doneSources, options))()
    tick(CANCEL_DELAY_MS)

    assert.equal(kept.controller.signal.aborted, false)
    assert.equal(done.controller.signal.aborted, false)
  })

  test('a new watcher starts the full delay again', (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('full-delay')]
    const key = cacheKey(sources, options)
    const entry = getEntry(sources, options, pendingLoad)

    watch(key)()
    tick(CANCEL_DELAY_MS - 100)
    watch(key)()
    tick(CANCEL_DELAY_MS - 1)

    assert.equal(entry.controller.signal.aborted, false)

    tick(1)

    assert.equal(entry.controller.signal.aborted, true)
  })

  test('a second call to unwatch does not remove another watcher', (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('two-watchers')]
    const key = cacheKey(sources, options)
    const entry = getEntry(sources, options, pendingLoad)
    const unwatchFirst = watch(key)
    const unwatchSecond = watch(key)

    unwatchFirst()
    unwatchFirst()
    tick(CANCEL_DELAY_MS)

    assert.equal(entry.controller.signal.aborted, false)

    unwatchSecond()
    tick(CANCEL_DELAY_MS)

    assert.equal(entry.controller.signal.aborted, true)
  })

  test('never cancels a failed load', async (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('failed')]
    const entry = getEntry(sources, options, async () => {
      throw new Error('broken')
    })
    await entry.promise

    watch(cacheKey(sources, options))()
    tick(CANCEL_DELAY_MS)

    assert.equal(entry.controller.signal.aborted, false)
    assert.equal(getEntry(sources, options, pendingLoad), entry)
  })

  test('cancels of a stable function Source do not cause a warning', async (t) => {
    const warn = t.mock.method(console, 'warn', () => {})
    const {tick} = fakeTimers(t)
    // A module-scope function that waits until its signal aborts.
    const waiting = async ({signal}: {signal: AbortSignal}): Promise<string> =>
      // oxlint-disable-next-line promise/avoid-new -- a load that waits
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason))
      })
    const sources = [waiting]
    const key = cacheKey(sources, options)

    for (const _mount of [1, 2, 3, 4]) {
      getEntry(sources, options, pendingLoad)
      watch(key)()
      tick(CANCEL_DELAY_MS)
      // The cancelled load settles in the next tasks.
      // oxlint-disable-next-line no-await-in-loop -- one mount at a time
      await setImmediate()
    }

    assert.equal(warn.mock.callCount(), 0)
  })

  test('after 3 cancels for one key, the load finishes', (t) => {
    const {tick} = fakeTimers(t)
    const sources = [url('loop')]
    const key = cacheKey(sources, options)
    const aborted: boolean[] = []

    for (let loop = 0; loop < 4; loop += 1) {
      const entry = getEntry(sources, options, pendingLoad)
      watch(key)()
      tick(CANCEL_DELAY_MS)
      aborted.push(entry.controller.signal.aborted)
    }

    assert.deepEqual(aborted, [true, true, true, false])
  })

  test('the cancel counts keep only the newest keys', (t) => {
    const {tick} = fakeTimers(t)
    // Each call with the same name uses the same key.
    const cancel = (name: string): boolean => {
      const sources = [`${name}-counts.png`]
      const entry = getEntry(sources, options, pendingLoad)
      watch(cacheKey(sources, options))()
      tick(CANCEL_DELAY_MS)
      return entry.controller.signal.aborted
    }
    for (let loop = 0; loop < 3; loop += 1) cancel('old')

    assert.equal(cancel('old'), false)

    for (let index = 0; index < MAX_CANCEL_COUNT_KEYS; index += 1) {
      cancel(`other-${index}`)
    }

    // The count of the old key is forgotten, so a cancel is permitted again.
    assert.equal(cancel('old'), true)
  })

  test('a load that ends in the delay stops its cancel timer', async (t) => {
    fakeTimers(t)
    // These spies record the fake timer functions.
    const set = mock.method(globalThis, 'setTimeout')
    const clear = mock.method(globalThis, 'clearTimeout')
    try {
      const sources = [url('ends')]
      let end = (): void => {}
      // oxlint-disable-next-line promise/avoid-new -- a load that waits
      const ended = new Promise<void>((resolve) => {
        end = resolve
      })
      const entry = getEntry(sources, options, async () => ended)
      watch(cacheKey(sources, options))()

      assert.equal(set.mock.callCount(), 1)
      const timer = set.mock.calls[0]?.result

      end()
      await entry.promise

      assert.ok(clear.mock.calls.some((call) => call.arguments[0] === timer))
    } finally {
      // Restore the spies before the test context restores the timers.
      set.mock.restore()
      clear.mock.restore()
    }
  })
})
