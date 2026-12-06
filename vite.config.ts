import {defineConfig} from 'vite-plus'
import {playwright} from 'vite-plus/test/browser-playwright'

declare const process: {env: Record<string, string | undefined>}

// To use a Chrome that is installed, set CHROME_PATH. Then Playwright does not
// need its own Chromium.
const chromium = {
  browser: 'chromium',
  provider: playwright({
    launchOptions: {executablePath: process.env.CHROME_PATH},
  }),
} as const

export default defineConfig({
  publicDir: 'dev/public',
  build: {
    outDir: 'dist/dev',
  },
  pack: {
    entry: ['src/index.tsx'],
    format: ['esm', 'cjs'],
    outDir: 'dist/lib',
    tsconfig: 'tsconfig.lib.json',
    dts: true,
    platform: 'neutral',
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/**/*.browser.test.{ts,tsx}'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.{ts,tsx}'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [chromium],
          },
        },
      },
    ],
  },
})
