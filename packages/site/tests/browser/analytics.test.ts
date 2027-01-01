import {expect, onTestFinished, test, vi} from 'vite-plus/test'
import {page} from 'vite-plus/test/browser'
import setUpAnalytics from '#src/analytics.ts'

const tagManager = 'https://www.googletagmanager.com/gtm.js?id=GTM-NQ43DCRC'
const cloudflare = 'https://static.cloudflareinsights.com/beacon.min.js'

/**
 * Records the scripts that the page would add instead of adding them, so the
 * tests send no requests.
 */
function recordScripts(): HTMLScriptElement[] {
  const scripts: HTMLScriptElement[] = []
  const append = vi
    .spyOn(document.head, 'append')
    .mockImplementation((...nodes) => {
      for (const node of nodes) {
        if (node instanceof HTMLScriptElement) scripts.push(node)
      }
    })
  onTestFinished(() => {
    append.mockRestore()
    localStorage.clear()
    globalThis.dataLayer = undefined
    document.body.innerHTML = ''
  })
  return scripts
}

/** Renders the hidden banner, as in the HTML of a page, and sets it up. */
function openPage(): void {
  document.body.innerHTML = `
    <section aria-label="Analytics consent" hidden>
      <button type="button" data-consent="denied">Decline</button>
      <button type="button" data-consent="granted">Accept</button>
    </section>`
  const banner = document.querySelector('section')
  if (banner) setUpAnalytics(banner)
}

test('loads nothing before the visitor chooses', async () => {
  const scripts = recordScripts()
  openPage()

  await expect.element(page.getByRole('region')).toBeVisible()
  expect(scripts).toStrictEqual([])
  expect(globalThis.dataLayer).toBeUndefined()
})

test('loads nothing after the visitor declines', async () => {
  const scripts = recordScripts()
  openPage()
  await page.getByRole('button', {name: 'Decline'}).click()

  expect(page.getByRole('region').query()).toBeNull()

  openPage()

  expect(page.getByRole('region').query()).toBeNull()
  expect(scripts).toStrictEqual([])
  expect(globalThis.dataLayer).toBeUndefined()
})

test('loads each script once after the visitor accepts', async () => {
  const scripts = recordScripts()
  openPage()
  await page.getByRole('button', {name: 'Accept'}).click()

  expect(page.getByRole('region').query()).toBeNull()
  expect(scripts.map(({src}) => src)).toStrictEqual([tagManager, cloudflare])

  expect(scripts[1]?.dataset.cfBeacon).toBe(
    '{"token":"2d1143e1f2aa4b8eadeffa548e506701"}',
  )
})

test('denies ad storage before Tag Manager starts', async () => {
  recordScripts()
  openPage()
  await page.getByRole('button', {name: 'Accept'}).click()

  const [consent, start] = globalThis.dataLayer ?? []

  // Tag Manager ignores a command that is an array.
  expect(Object.prototype.toString.call(consent)).toBe('[object Arguments]')
  expect(start).toHaveProperty('event', 'gtm.js')
  expect(Object.values(consent ?? {})).toStrictEqual([
    'consent',
    'default',
    {
      ad_personalization: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      analytics_storage: 'granted',
    },
  ])
})

test('loads the scripts without the banner on the next page', async () => {
  const scripts = recordScripts()
  openPage()
  await page.getByRole('button', {name: 'Accept'}).click()
  scripts.length = 0
  openPage()

  expect(page.getByRole('region').query()).toBeNull()
  expect(scripts.map(({src}) => src)).toStrictEqual([tagManager, cloudflare])
})
