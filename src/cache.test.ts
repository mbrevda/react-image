import {describe, expect, test, vi} from 'vite-plus/test'
import {
  type Load,
  cacheKey,
  getEntry,
  normalizeSources,
  removeFunctionEntries,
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
    const load = vi.fn(async () => {})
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
    const load = vi.fn(async (src: string) => {
      if (src === broken) throw new Error('404')
    })

    const entry = getEntry([broken, good, other], options, load)

    await expect(entry.promise).resolves.toStrictEqual({
      src: good,
      status: 'loaded',
    })
    expect(load.mock.calls).toStrictEqual([[broken], [good]])
  })

  test('a Load failure resolves with each error, and never rejects', async () => {
    const first = new Error('first')
    const second = new Error('second')
    const errors = [first, second]
    const load = vi.fn(async () => {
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
    const load = vi.fn(async () => {})

    const entry = getEntry([], {...options, decode: false}, load)

    expect(entry.result?.status).toBe('failed')
    expect(load).not.toHaveBeenCalled()
  })

  test('a function Source gives the URL that loads', async () => {
    const load = vi.fn(async () => {})
    const source = vi.fn(async () => 'blob:image')

    const entry = getEntry([source], options, load)

    await expect(entry.promise).resolves.toStrictEqual({
      src: 'blob:image',
      status: 'loaded',
    })
    expect(load.mock.calls).toStrictEqual([['blob:image']])
    expect(source).toHaveBeenCalledWith({signal: entry.controller.signal})
  })

  test('a function Source that rejects goes to the next Source', async () => {
    const load = vi.fn(async () => {})
    const error = new Error('401')
    const failing = async (): Promise<string> => {
      throw error
    }
    const good = url('after-function')

    const entry = getEntry([failing, good], options, load)
    const result = await entry.promise

    expect(result).toStrictEqual({src: good, status: 'loaded'})
    expect(load.mock.calls).toStrictEqual([[good]])
  })

  test('a broken URL goes to a function Source, and each error is kept', async () => {
    const broken = url('broken-before-function')
    const urlError = new Error('404')
    const functionError = new Error('401')
    const load = vi.fn(async (src: string) => {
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
    expect(load.mock.calls).toStrictEqual([[broken], ['blob:broken']])
  })

  test('a function Source that gives no URL is a failure', async () => {
    const load = vi.fn(async () => {})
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
