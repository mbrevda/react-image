import {useSyncExternalStore} from 'react'

// The value never changes, so there is nothing to unsubscribe.
const unsubscribe = (): void => undefined
const subscribe = (): (() => void) => unsubscribe

/**
 * Is false on the server and during hydration, and true after that. Then the
 * server output and the first browser render are the same.
 */
export default function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
