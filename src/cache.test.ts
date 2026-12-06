import {describe, expect, test, vi} from 'vite-plus/test'
import {
  CANCEL_DELAY_MS,
  type Load,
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

describe('normalizeSources', () => {
  test('a string, a list and a list with empty Sources are the same', () => {
    expect(normalizeSources('a.jpg')).toStrictEqual(['a.jpg'])
    expect(normalizeSources(['a.jpg'])).toStrictEqual(['a.jpg'])
    expect(normalizeSources(['', 'a.jpg'])).toStrictEqual(['a.jpg'])
  })

  test('keeps function Sources', () => {
    const source = async (): Promise<string> => 'a.jpg'

    expect(normalizeSources(['', source])).toStrictEqual([source])
    expect(normalizeSources(source)).toStrictEqual([source])
  })

  test('removes values that are not Sources', () => {
    expect(normalizeSources(undefined)).toStrictEqual([])
    expect(normalizeSources(null)).toStrictEqual([])
  })
})

describe('cacheKey', () => {
  test('lists with the same joined text have different keys', () => {
    expect(cacheKey(['ab', 'c'], options)).not.toBe(
      cacheKey(['a', 'bc'], options),
    )
  })

  test('decode changes the key', () => {
    expect(cacheKey(['a'], {...options, decode: false})).not.toBe(
      cacheKey(['a'], options),
    )
  })

  test('crossOrigin changes the key, and "" is the same as "anonymous"', () => {
    const anonymous = cacheKey(['a'], {...options, crossOrigin: 'anonymous'})

    expect(cacheKey(['a'], {...options, crossOrigin: ''})).toBe(anonymous)
    expect(cacheKey(['a'], options)).not.toBe(anonymous)
    expect(
      cacheKey(['a'], {...options, crossOrigin: 'use-credentials'}),
    ).not.toBe(anonymous)
  })
})

describe('cacheKey with function Sources', () => {
  test('the identity of the function is the key', () => {
    const first = async (): Promise<string> => 'a.png'
    const second = async (): Promise<string> => 'a.png'

    expect(cacheKey([first], options)).toBe(cacheKey([first], options))
    expect(cacheKey([first], options)).not.toBe(cacheKey([second], options))
  })

  test('a function Source and a URL never have the same key', () => {
    const source = async (): Promise<string> => 'a.png'
    const key = cacheKey([source], options)
    const [[id]] = JSON.parse(key) as [[number]]

    expect(cacheKey([String(id)], options)).not.toBe(key)
  })

  test('the entries of a collected function Source are removed', async () => {
    const source = async (): Promise<string> => 'a.png'
    const load: Load = async () => {}
    const entry = getEntry([source], options, load)
    await entry.promise
    const [[id]] = JSON.parse(cacheKey([source], options)) as [[number]]

    // The garbage collector calls this after it removes the function.
    removeFunctionEntries(id)

    expect(getEntry([source], options, load)).not.toBe(entry)
  })
})

describe('getEntry', () => {
  test('gives the same entry for the same key and loads only once', async () => {
    const src = url('same')
    const load = vi.fn<Load>(async () => {})
    const first = getEntry([src], options, load)
    const second = getEntry([src], options, load)

    expect(second).toBe(first)
    await expect(first.promise).resolves.toStrictEqual({src, status: 'loaded'})
    expect(first.result).toStrictEqual({src, status: 'loaded'})
    expect(load).toHaveBeenCalledOnce()
  })

  test('tries the Sources in order and gives the first that loads', async () => {
    const broken = url('broken')
    const good = url('good')
    const other = url('other')
    const load = vi.fn<Load>(async (src) => {
      if (src === broken) throw new Error('404')
    })

    const entry = getEntry([broken, good, other], options, load)

    await expect(entry.promise).resolves.toStrictEqual({
      src: good,
      status: 'loaded',
    })
    expect(load.mock.calls.map(([src]) => src)).toStrictEqual([broken, good])
  })

  test('a Load failure resolves with each error, and never rejects', async () => {
    const first = new Error('first')
    const second = new Error('second')
    const errors = [first, second]
    const load = vi.fn<Load>(async () => {
      throw errors.shift()
    })

    const entry = getEntry([url('a'), url('b')], options, load)
    const result = await entry.promise

    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.error).toBeInstanceOf(
      ImageLoadError,
    )
    expect(result.status === 'failed' && result.error.errors).toStrictEqual([
      first,
      second,
    ])
  })

  test('an empty Source list fails immediately and loads nothing', () => {
    const load = vi.fn<Load>(async () => {})

    const entry = getEntry([], {...options, decode: false}, load)

    expect(entry.result?.status).toBe('failed')
    expect(load).not.toHaveBeenCalled()
  })

  test('a function Source gives the URL that loads', async () => {
    const load = vi.fn<Load>(async () => {})
    const source = vi.fn(async () => 'blob:image')

    const entry = getEntry([source], options, load)

    await expect(entry.promise).resolves.toStrictEqual({
      src: 'blob:image',
      status: 'loaded',
    })
    expect(load.mock.calls.map(([src]) => src)).toStrictEqual(['blob:image'])
    expect(source).toHaveBeenCalledWith({signal: entry.controller.signal})
  })

  test('a function Source that rejects goes to the next Source', async () => {
    const load = vi.fn<Load>(async () => {})
    const error = new Error('401')
    const failing = async (): Promise<string> => {
      throw error
    }
    const good = url('after-function')

    const entry = getEntry([failing, good], options, load)
    const result = await entry.promise

    expect(result).toStrictEqual({src: good, status: 'loaded'})
    expect(load.mock.calls.map(([src]) => src)).toStrictEqual([good])
  })

  test('a broken URL goes to a function Source, and each error is kept', async () => {
    const broken = url('broken-before-function')
    const urlError = new Error('404')
    const functionError = new Error('401')
    const load = vi.fn<Load>(async (src) => {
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

    expect(result.status === 'failed' && result.error.errors).toStrictEqual([
      urlError,
      urlError,
      functionError,
    ])
    expect(load.mock.calls.map(([src]) => src)).toStrictEqual([
      broken,
      'blob:broken',
    ])
  })

  test('a function Source that gives no URL is a failure', async () => {
    const load = vi.fn<Load>(async () => {})
    const empty = async (): Promise<string> => ''
    // A function Source that is not typed correctly.
    const nothing = (async () => undefined) as unknown as () => Promise<string>

    const result = await getEntry([empty, nothing], options, load).promise
    const typeError = new TypeError(
      'react-image: a function Source must resolve to a URL',
    )

    expect(result.status === 'failed' && result.error.errors).toStrictEqual([
      typeError,
      typeError,
    ])
    expect(load).not.toHaveBeenCalled()
  })

  test('result is undefined while the load is pending', () => {
    const entry = getEntry(
      [url('pending')],
      options,
      // A load that never settles.
      // oxlint-disable-next-line promise/avoid-new
      () => new Promise(() => {}),
    )

    expect(entry.result).toBeUndefined()
  })

  test('a settled entry promise has the fields that use() reads', async () => {
    // With these fields, `use()` gives the value in each render after the
    // load, and does not suspend again.
    const src = url('fields')
    const entry = getEntry([src], options, async () => {})

    expect(entry.promise).not.toHaveProperty('status')

    await entry.promise

    expect(entry.promise).toMatchObject({
      status: 'fulfilled',
      value: {src, status: 'loaded'},
    })

    expect(getEntry([], options, async () => {}).promise).toMatchObject({
      status: 'fulfilled',
      value: {status: 'failed'},
    })
  })
})

describe('cancel', () => {
  // A load that never settles until its signal aborts.
  const pendingLoad = vi.fn<Load>(
    async (_src, signal) =>
      // oxlint-disable-next-line promise/avoid-new -- a load that waits
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason))
      }),
  )

  test('cancels a pending load after the last watcher stops', async () => {
    vi.useFakeTimers()
    try {
      const sources = [url('cancel')]
      const entry = getEntry(sources, options, pendingLoad)
      const unwatch = watch(cacheKey(sources, options))

      unwatch()
      vi.advanceTimersByTime(CANCEL_DELAY_MS - 1)

      expect(entry.controller.signal.aborted).toBe(false)

      vi.advanceTimersByTime(1)

      expect(entry.controller.signal.aborted).toBe(true)
      await expect(entry.promise).resolves.toStrictEqual({status: 'cancelled'})
      expect(entry.result).toBeUndefined()
      // A cancelled entry is removed. The next read starts a new load.
      expect(getEntry(sources, options, pendingLoad)).not.toBe(entry)
    } finally {
      vi.useRealTimers()
    }
  })

  test('a new watcher in the delay keeps the load', () => {
    vi.useFakeTimers()
    try {
      const sources = [url('remount')]
      const key = cacheKey(sources, options)
      const entry = getEntry(sources, options, pendingLoad)

      watch(key)()
      const unwatchAgain = watch(key)
      vi.advanceTimersByTime(CANCEL_DELAY_MS)

      expect(entry.controller.signal.aborted).toBe(false)

      unwatchAgain()
    } finally {
      vi.useRealTimers()
    }
  })

  test('never cancels a kept load or a load that ended', async () => {
    vi.useFakeTimers()
    try {
      const keptSources = [url('kept')]
      const kept = getEntry(keptSources, options, pendingLoad)
      kept.kept = true
      const doneSources = [url('done')]
      const done = getEntry(doneSources, options, async () => {})
      await done.promise

      watch(cacheKey(keptSources, options))()
      watch(cacheKey(doneSources, options))()
      vi.advanceTimersByTime(CANCEL_DELAY_MS)

      expect(kept.controller.signal.aborted).toBe(false)
      expect(done.controller.signal.aborted).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  test('a new watcher starts the full delay again', () => {
    vi.useFakeTimers()
    try {
      const sources = [url('full-delay')]
      const key = cacheKey(sources, options)
      const entry = getEntry(sources, options, pendingLoad)

      watch(key)()
      vi.advanceTimersByTime(CANCEL_DELAY_MS - 100)
      watch(key)()
      vi.advanceTimersByTime(CANCEL_DELAY_MS - 1)

      expect(entry.controller.signal.aborted).toBe(false)

      vi.advanceTimersByTime(1)

      expect(entry.controller.signal.aborted).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  test('a second call to unwatch does not remove another watcher', () => {
    vi.useFakeTimers()
    try {
      const sources = [url('two-watchers')]
      const key = cacheKey(sources, options)
      const entry = getEntry(sources, options, pendingLoad)
      const unwatchFirst = watch(key)
      const unwatchSecond = watch(key)

      unwatchFirst()
      unwatchFirst()
      vi.advanceTimersByTime(CANCEL_DELAY_MS)

      expect(entry.controller.signal.aborted).toBe(false)

      unwatchSecond()
      vi.advanceTimersByTime(CANCEL_DELAY_MS)

      expect(entry.controller.signal.aborted).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  test('never cancels a failed load', async () => {
    vi.useFakeTimers()
    try {
      const sources = [url('failed')]
      const entry = getEntry(sources, options, async () => {
        throw new Error('broken')
      })
      await entry.promise

      watch(cacheKey(sources, options))()
      vi.advanceTimersByTime(CANCEL_DELAY_MS)

      expect(entry.controller.signal.aborted).toBe(false)
      expect(getEntry(sources, options, pendingLoad)).toBe(entry)
    } finally {
      vi.useRealTimers()
    }
  })

  test('cancels of a stable function Source do not cause a warning', async () => {
    using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.useFakeTimers()
    try {
      // A module-scope function that waits until its signal aborts.
      const waiting = async ({
        signal,
      }: {
        signal: AbortSignal
      }): Promise<string> =>
        // oxlint-disable-next-line promise/avoid-new -- a load that waits
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason))
        })
      const sources = [waiting]
      const key = cacheKey(sources, options)

      for (const _mount of [1, 2, 3, 4]) {
        getEntry(sources, options, pendingLoad)
        watch(key)()
        // oxlint-disable-next-line no-await-in-loop -- one mount at a time
        await vi.advanceTimersByTimeAsync(CANCEL_DELAY_MS)
      }

      expect(warn).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  test('after 3 cancels for one key, the load finishes', () => {
    vi.useFakeTimers()
    try {
      const sources = [url('loop')]
      const key = cacheKey(sources, options)
      const aborted: boolean[] = []

      for (let loop = 0; loop < 4; loop += 1) {
        const entry = getEntry(sources, options, pendingLoad)
        watch(key)()
        vi.advanceTimersByTime(CANCEL_DELAY_MS)
        aborted.push(entry.controller.signal.aborted)
      }

      expect(aborted).toStrictEqual([true, true, true, false])
    } finally {
      vi.useRealTimers()
    }
  })

  test('the cancel counts keep only the newest keys', () => {
    vi.useFakeTimers()
    try {
      // Each call with the same name uses the same key.
      const cancel = (name: string): boolean => {
        const sources = [`${name}-counts.png`]
        const entry = getEntry(sources, options, pendingLoad)
        watch(cacheKey(sources, options))()
        vi.advanceTimersByTime(CANCEL_DELAY_MS)
        return entry.controller.signal.aborted
      }
      for (let loop = 0; loop < 3; loop += 1) cancel('old')

      expect(cancel('old')).toBe(false)

      for (let index = 0; index < MAX_CANCEL_COUNT_KEYS; index += 1) {
        cancel(`other-${index}`)
      }

      // The count of the old key is forgotten, so a cancel is permitted again.
      expect(cancel('old')).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  test('a load that ends in the delay stops its cancel timer', async () => {
    vi.useFakeTimers()
    try {
      const sources = [url('ends')]
      let end = (): void => {}
      // oxlint-disable-next-line promise/avoid-new -- a load that waits
      const ended = new Promise<void>((resolve) => {
        end = resolve
      })
      const entry = getEntry(sources, options, async () => ended)
      watch(cacheKey(sources, options))()

      expect(vi.getTimerCount()).toBe(1)

      end()
      await entry.promise

      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})
