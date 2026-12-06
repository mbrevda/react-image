import {vi} from 'vite-plus/test'

/**
 * Hides each console error that holds `text`. React writes a caught error to
 * the console, and some tests expect this error. All other errors still go to
 * the console and to the check in `vitest.setup.ts`.
 */
export default function hideConsoleError(text: string): Disposable {
  const write = console.error
  return vi.spyOn(console, 'error').mockImplementation((...data: unknown[]) => {
    if (!data.map(String).join(' ').includes(text)) write(...data)
  })
}
