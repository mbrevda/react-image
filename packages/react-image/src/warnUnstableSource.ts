import isDevelopment from '#src/isDevelopment.ts'

type Record = {
  count: number
  settledUnreadAt: number | undefined
  /** The function of the last load. */
  last: WeakRef<object> | undefined
}

// The time between the end of a load and the next render. React renders a
// suspended component again soon after its load ends.
const RETRY_WINDOW_MS = 1000

// The number of loops before the warning.
const LOOPS_BEFORE_WARNING = 3

// One record for each position and function code.
const records = new Map<string, Record>()
// The record keys of each load. A load is its promise.
const loadKeys = new WeakMap<Promise<unknown>, string[]>()
const readLoads = new WeakSet<Promise<unknown>>()
let warned = false

function warn(): void {
  if (warned) return
  warned = true
  records.clear()
  console.warn(
    'react-image: a function Source changes on each render, so the image loads again and again. Make the function one time: put it at module scope, or use `useCallback` in a component that does not suspend.',
  )
}

/** Each function Source, with its record key. Bound functions have no code,
 * so they have no key. */
function functionsOf(
  sources: readonly unknown[],
): {key: string; source: object}[] {
  const found: {key: string; source: object}[] = []
  for (const [index, source] of sources.entries()) {
    if (typeof source !== 'function') continue
    const code = String(source)
    if (!code.includes('[native code]')) {
      found.push({key: `${index}:${code}`, source})
    }
  }
  return found
}

function recordOf(key: string): Record {
  let record = records.get(key)
  if (!record) {
    record = {count: 0, last: undefined, settledUnreadAt: undefined}
    records.set(key, record)
  }
  return record
}

/**
 * In development, finds function Sources that a component makes during
 * render. A new function is a new cache key, so each render starts a new load,
 * and the component suspends again and again.
 *
 * The sign of this loop: a load ends, no component reads its result, and
 * immediately after, a function with the same code at the same position
 * starts a new load. After some loops, a warning shows one time.
 */
function trackLoad(sources: readonly unknown[], load: Promise<unknown>): void {
  if (warned || !isDevelopment()) return
  const found = functionsOf(sources)
  if (found.length === 0) return
  const keys = found.map(({key}) => key)
  loadKeys.set(load, keys)

  const now = Date.now()
  for (const {key, source} of found) {
    const record = recordOf(key)
    const {last, settledUnreadAt} = record
    record.settledUnreadAt = undefined
    record.last = new WeakRef(source)
    // The same function is not a loop. A different Source in the list changed.
    if (last?.deref() === source || settledUnreadAt === undefined) continue
    // A load that starts long after the last load is not a loop.
    if (now - settledUnreadAt > RETRY_WINDOW_MS) {
      record.count = 0
      continue
    }
    record.count += 1
    if (record.count >= LOOPS_BEFORE_WARNING) {
      warn()
      return
    }
  }

  load
    .then(() => {
      if (warned || readLoads.has(load)) return
      for (const key of keys) recordOf(key).settledUnreadAt = Date.now()
    })
    .catch(() => undefined)
}

/** Records that a load was cancelled. A cancel is not a loop, so the load
 * does not count as unread. */
function markCancelled(load: Promise<unknown>): void {
  if (warned || !isDevelopment()) return
  readLoads.add(load)
}

/** Records that a component read the result of the load. */
function markRead(load: Promise<unknown>): void {
  if (warned || !isDevelopment() || readLoads.has(load)) return
  readLoads.add(load)
  for (const key of loadKeys.get(load) ?? []) {
    const record = recordOf(key)
    record.count = 0
    record.settledUnreadAt = undefined
  }
}

/** True when a function Source at a position has a new identity, but the
 * same code. */
function hasNewFunction(
  previous: readonly unknown[],
  next: readonly unknown[],
): boolean {
  return next.some((source, index) => {
    const old = previous[index]
    return (
      typeof source === 'function' &&
      typeof old === 'function' &&
      source !== old &&
      String(source) === String(old) &&
      !String(source).includes('[native code]')
    )
  })
}

type CommitHistory = {
  count: number
  /** The time of the last commit with a new function. */
  changedAt: number
  sources: readonly unknown[]
}

/**
 * In development, finds a component that gets a new function Source at each
 * commit. Call it in an effect after each commit, with the Sources of that
 * commit.
 *
 * A component that changes the function on purpose, for example with
 * `useCallback` and a new id, can also change it at each commit. But a person
 * does not usually change the id again and again in less than
 * `RETRY_WINDOW_MS`. Thus only fast changes count.
 */
function checkCommit(
  history: CommitHistory,
  sources: readonly unknown[],
): void {
  if (warned) {
    history.sources = []
    return
  }
  if (!isDevelopment()) return
  const now = Date.now()
  if (!hasNewFunction(history.sources, sources)) {
    history.count = 0
  } else {
    const fast = now - history.changedAt <= RETRY_WINDOW_MS
    history.count = fast ? history.count + 1 : 1
    history.changedAt = now
  }
  history.sources = sources
  if (history.count >= LOOPS_BEFORE_WARNING) {
    warn()
    history.sources = []
  }
}

export {checkCommit, markCancelled, markRead, trackLoad}
export type {CommitHistory}
