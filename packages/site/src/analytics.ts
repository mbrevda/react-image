const CONSENT_KEY = 'analytics-consent'
const GTM_ID = 'GTM-NQ43DCRC'
const CLOUDFLARE_TOKEN = '2d1143e1f2aa4b8eadeffa548e506701'

type Consent = 'denied' | 'granted'

declare global {
  // Only `var` adds a property to the type of `globalThis`.
  var dataLayer: unknown[] | undefined
}

function readConsent(): Consent | undefined {
  try {
    const value = localStorage.getItem(CONSENT_KEY)
    return value === 'granted' || value === 'denied' ? value : undefined
  } catch {
    // The browser blocks storage, so the banner shows on every page.
    return undefined
  }
}

function saveConsent(value: Consent): void {
  try {
    localStorage.setItem(CONSENT_KEY, value)
  } catch {
    // The choice applies only to this page.
  }
}

function gtag(..._command: unknown[]): void {
  // Tag Manager reads a command only from an `arguments` object.
  // oxlint-disable-next-line prefer-rest-params
  globalThis.dataLayer?.push(arguments)
}

function loadTagManager(): void {
  globalThis.dataLayer ??= []
  gtag('consent', 'default', {
    ad_personalization: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    analytics_storage: 'granted',
  })
  globalThis.dataLayer.push({event: 'gtm.js', 'gtm.start': Date.now()})

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.append(script)
}

function loadCloudflare(): void {
  const script = document.createElement('script')
  script.type = 'module'
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  script.dataset.cfBeacon = JSON.stringify({token: CLOUDFLARE_TOKEN})
  document.head.append(script)
}

// A request for either script already sends the IP address and the user agent,
// so neither loads before the visitor accepts.
function loadAnalytics(): void {
  loadTagManager()
  loadCloudflare()
}

/**
 * Loads the analytics for a visitor who accepted, and shows the banner to a
 * visitor who has not chosen. Each button in the banner has its choice in
 * `data-consent`.
 */
export default function setUpAnalytics(banner: HTMLElement): void {
  const consent = readConsent()
  if (consent === 'granted') loadAnalytics()
  if (consent) return

  for (const button of banner.querySelectorAll<HTMLButtonElement>(
    'button[data-consent]',
  )) {
    button.addEventListener('click', () => {
      const choice = button.dataset.consent === 'granted' ? 'granted' : 'denied'
      banner.hidden = true
      saveConsent(choice)
      if (choice === 'granted') loadAnalytics()
    })
  }
  banner.hidden = false
}
