// The library has no Node types. Bundlers replace `process.env.NODE_ENV`.
declare const process: {env: {NODE_ENV?: string}}

/**
 * Is true when the app is not a production build. The code reads
 * `process.env.NODE_ENV` directly, so that bundlers can replace it and remove
 * the development code. Without a bundler, `process` can be missing. Then the
 * read throws, and the function returns false.
 */
export default function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production'
  } catch {
    return false
  }
}
