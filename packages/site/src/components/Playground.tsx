import {
  type ReactNode,
  version as reactVersion,
  useEffect,
  useState,
} from 'react'
import {Img} from 'react-image'
// A named import. Thus, the bundle gets only the version.
import {version} from '#react-image/package.json'
import {registerServiceWorker} from '#tests/cases/serviceWorker.ts'
// `?url` gives the URL. Without it, Astro gives an image object. `?no-inline`
// keeps it out of a `data:` URL, because the service worker cannot change one.
import photoA from '#tests/fixtures/photo-a.svg?url&no-inline'
import photoB from '#tests/fixtures/photo-b.svg?url&no-inline'

type CrossOriginSetting = '' | 'none' | 'anonymous' | 'use-credentials'

type Settings = {
  sources: string[]
  decode: boolean
  crossOrigin: CrossOriginSetting
  loader: string
  unloader: string
}

const defaults: Settings = {
  crossOrigin: 'none',
  decode: true,
  loader: 'Loading…',
  sources: [photoA],
  unloader: 'No image',
}

const repo = 'https://github.com/mbrevda/react-image'

// The fixture URLs have a hash that changes with the file. In the page URL,
// a short name replaces the fixture URL. Thus, old links continue to work.
const fixtures: [name: string, url: string][] = [
  ['photo-a', photoA],
  ['photo-b', photoB],
]
const fixturePrefix = 'fixture:'

/** Changes a fixture URL to its short name. */
function toParameter(source: string): string {
  for (const [name, url] of fixtures) {
    if (source.startsWith(url)) {
      return `${fixturePrefix}${name}${source.slice(url.length)}`
    }
  }
  return source
}

/** Changes a short fixture name back to the fixture URL. */
function fromParameter(value: string): string {
  for (const [name, url] of fixtures) {
    if (value.startsWith(`${fixturePrefix}${name}`)) {
      return `${url}${value.slice(fixturePrefix.length + name.length)}`
    }
  }
  return value
}

/** Reads the settings from the URL. A missing value uses the default. */
function readSettings(search: string): Settings {
  const params = new URLSearchParams(search)
  const sources = params.getAll('src').map(fromParameter)
  const crossOrigin = params.get('crossOrigin')
  return {
    crossOrigin:
      crossOrigin === '' ||
      crossOrigin === 'anonymous' ||
      crossOrigin === 'use-credentials'
        ? crossOrigin
        : 'none',
    decode: params.get('decode') !== 'false',
    loader: params.get('loader') ?? defaults.loader,
    // `empty` keeps an empty Source list. It has no `src` parameters.
    sources:
      params.has('src') || params.has('empty') ? sources : defaults.sources,
    unloader: params.get('unloader') ?? defaults.unloader,
  }
}

/** Writes the settings to a query string. */
function writeSettings(settings: Settings): string {
  const params = new URLSearchParams()
  for (const source of settings.sources) {
    params.append('src', toParameter(source))
  }
  if (settings.sources.length === 0) params.set('empty', '')
  if (!settings.decode) params.set('decode', 'false')
  if (settings.crossOrigin !== 'none') {
    params.set('crossOrigin', settings.crossOrigin)
  }
  params.set('loader', settings.loader)
  params.set('unloader', settings.unloader)
  return params.toString()
}

/** Adds a query parameter to the URL, before its fragment. */
function withParameter(url: string, parameter: string): string {
  const [path = '', ...fragment] = url.split('#')
  const separator = path.includes('?') ? '&' : '?'
  return [`${path}${separator}${parameter}`, ...fragment].join('#')
}

/** Writes a string as a TypeScript string, in single quotes. */
function quote(text: string): string {
  return `'${JSON.stringify(text)
    .slice(1, -1)
    .replaceAll("'", String.raw`\'`)
    .replaceAll(String.raw`\"`, '"')}'`
}

/** Writes a browser test, in the format of the tests in the repo. */
function testCase(settings: Settings): string {
  const props = [
    `src={[${settings.sources.map(quote).join(', ')}]}`,
    "alt='case'",
    `loader={<span>{${quote(settings.loader)}}</span>}`,
    `unloader={<span>{${quote(settings.unloader)}}</span>}`,
  ]
  if (!settings.decode) props.push('decode={false}')
  if (settings.crossOrigin !== 'none') {
    props.push(`crossOrigin='${settings.crossOrigin}'`)
  }
  return `import {expect, test} from 'vite-plus/test'
import {render} from 'vitest-browser-react'
import {Img} from '#src/index.ts'
import red from '#tests/fixtures/red.ts'

test('img <describe the problem>', async () => {
  // Change the playground URLs to \`red\`, for example \`src={[red]}\`.
  // These tests do not use the service worker. Thus, '?delay' and '?fail' do
  // not operate.
  const screen = await render(
    <Img
      ${props.join('\n      ')}
    />,
  )

  // Write the result that you expect. For example:
  await expect.element(screen.getByAltText('case')).toBeVisible()
})
`
}

// GitHub does not accept a URL that is longer than approximately 8 kB.
const maxLinkLength = 7500

/** Makes the link that opens a new issue with the bug report form. */
function issueLink(settings: Settings): string {
  const playground = new URL(
    `?${writeSettings(settings)}`,
    globalThis.location.href,
  ).href
  const fields = {
    browser: navigator.userAgent,
    playground,
    react: reactVersion,
    template: 'bug.yml',
    test: testCase(settings),
    version,
  }
  const link = (values: Record<string, string>): string =>
    `${repo}/issues/new?${new URLSearchParams(values).toString()}`
  // If the link is too long, the form does not get the long fields.
  const full = link(fields)
  if (full.length <= maxLinkLength) return full
  const short = link({
    ...fields,
    test: 'Use "Copy as test case" in the playground.',
  })
  if (short.length <= maxLinkLength) return short
  return link({...fields, playground: '', test: ''})
}

type ServiceWorkerState = 'pending' | 'ready' | 'unavailable'

/**
 * Registers the service worker that delays or fails image requests. Before it
 * controls the page, `?delay` and `?fail` do not work.
 */
function useServiceWorker(): ServiceWorkerState {
  const [state, setState] = useState<ServiceWorkerState>('pending')
  useEffect(() => {
    let active = true
    registerServiceWorker()
      .then(() => {
        if (active) setState('ready')
      })
      .catch(() => {
        // Without the service worker, slow and broken Sources load normally.
        if (active) setState('unavailable')
      })
    return (): void => {
      active = false
    }
  }, [])
  return state
}

/** Adds `run` to a URL. A `data:` or `blob:` URL cannot have a parameter. */
function withRun(source: string, run: number): string {
  if (run === 0 || source === '' || /^(?:data|blob):/iu.test(source)) {
    return source
  }
  return withParameter(source, `run=${run}`)
}

/** The playground. It shows `Img` with the settings in the URL. */
export default function Playground(): ReactNode {
  // The page renders this component in the browser only (`client:only`).
  const [settings, setSettings] = useState(() =>
    readSettings(globalThis.location.search),
  )
  // Each "Load again" makes a new `Img`, with new Source URLs.
  const [run, setRun] = useState(0)
  const [copied, setCopied] = useState(false)
  const serviceWorker = useServiceWorker()

  function update(change: Partial<Settings>): void {
    const next = {...settings, ...change}
    setSettings(next)
    setCopied(false)
    try {
      globalThis.history.replaceState(null, '', `?${writeSettings(next)}`)
    } catch {
      // Safari limits the number of URL changes. The next change tries again.
    }
  }

  function updateSource(index: number, value: string): void {
    update({
      sources: settings.sources.map((source, i) =>
        i === index ? value : source,
      ),
    })
  }

  // A different `run` gives the Sources a different URL. Thus, the browser
  // and the cache load them again.
  const sources = settings.sources.map((source) => withRun(source, run))

  return (
    <div className='not-content playground'>
      <fieldset>
        <legend>Sources, in order</legend>
        {settings.sources.map((source, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- edited in place
          <div className='row' key={index}>
            <input
              aria-label={`Source ${index + 1}`}
              value={source}
              onChange={(event) => updateSource(index, event.target.value)}
            />
            <button
              type='button'
              onClick={() =>
                update({
                  sources: settings.sources.filter((_, i) => i !== index),
                })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <div className='row'>
          <button
            type='button'
            onClick={() => update({sources: [...settings.sources, photoB]})}
          >
            Add a Source
          </button>
          <button
            type='button'
            onClick={() =>
              update({
                sources: [
                  ...settings.sources,
                  withParameter(photoB, 'delay=2000'),
                ],
              })
            }
          >
            Add a slow Source
          </button>
          <button
            type='button'
            onClick={() =>
              update({
                sources: [...settings.sources, withParameter(photoA, 'fail')],
              })
            }
          >
            Add a broken Source
          </button>
        </div>
        <p className='hint'>
          A same-origin URL with <code>?delay=2000</code> loads after 2 s. A
          same-origin URL with <code>?fail</code> fails.
          {serviceWorker === 'unavailable'
            ? ' This browser cannot use the service worker. Thus, these URLs load normally.'
            : ''}
        </p>
      </fieldset>

      <fieldset>
        <legend>Options</legend>
        <label>
          <input
            type='checkbox'
            checked={settings.decode}
            onChange={(event) => update({decode: event.target.checked})}
          />{' '}
          <code>decode</code>
        </label>
        <label>
          <code>crossOrigin</code>{' '}
          <select
            value={settings.crossOrigin}
            onChange={(event) => {
              const {value} = event.target
              if (
                value === '' ||
                value === 'none' ||
                value === 'anonymous' ||
                value === 'use-credentials'
              ) {
                update({crossOrigin: value})
              }
            }}
          >
            <option value='none'>(not set)</option>
            <option value=''>""</option>
            <option value='anonymous'>anonymous</option>
            <option value='use-credentials'>use-credentials</option>
          </select>
        </label>
        <label>
          Loader text{' '}
          <input
            value={settings.loader}
            onChange={(event) => update({loader: event.target.value})}
          />
        </label>
        <label>
          Unloader text{' '}
          <input
            value={settings.unloader}
            onChange={(event) => update({unloader: event.target.value})}
          />
        </label>
      </fieldset>

      <div className='result'>
        {serviceWorker === 'pending' ? (
          <span className='state'>The service worker starts…</span>
        ) : (
          <Img
            key={run}
            src={sources}
            alt='Playground image'
            decode={settings.decode}
            crossOrigin={
              settings.crossOrigin === 'none' ? undefined : settings.crossOrigin
            }
            loader={<span className='state'>{settings.loader}</span>}
            unloader={<span className='state'>{settings.unloader}</span>}
          />
        )}
      </div>

      <div className='row'>
        <button type='button' onClick={() => setRun((value) => value + 1)}>
          Load again
        </button>
        <button
          type='button'
          onClick={() => {
            // Without HTTPS, the page has no clipboard.
            if (!('clipboard' in navigator)) return
            navigator.clipboard
              .writeText(testCase(settings))
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }}
        >
          {copied ? 'Copied' : 'Copy as test case'}
        </button>
        <a
          className='button'
          href={issueLink(settings)}
          target='_blank'
          rel='noreferrer'
        >
          Report a bug
        </a>
      </div>
    </div>
  )
}
