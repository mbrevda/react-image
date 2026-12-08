import {argosVitestPlugin} from '@argos-ci/storybook/vitest-plugin'
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin'
import {type UserConfig, defineConfig} from 'vite-plus'
import {playwright} from 'vite-plus/test/browser-playwright'

declare const process: {argv: string[]; env: Record<string, string | undefined>}

type BrowserConfig = NonNullable<NonNullable<UserConfig['test']>['browser']>

// To use a Chrome that is installed, set CHROME_PATH. Then Playwright does not
// need its own Chromium. The flags make text the same on each computer.
const chromium = {
  launchOptions: {
    args: ['--disable-lcd-text', '--font-render-hinting=none'],
    executablePath: process.env.CHROME_PATH,
  },
}

// The browser tests run in each of these browsers. Each project needs its own
// instance names.
function browsers(project: string): BrowserConfig {
  return {
    enabled: true,
    headless: true,
    instances: (['chromium', 'firefox', 'webkit'] as const).map((browser) => ({
      browser,
      name: `${project} (${browser})`,
      provider: playwright(browser === 'chromium' ? chromium : {}),
    })),
    provider: playwright(),
  }
}

// The build and the tests of the library. The format and lint settings are in
// the vite.config.ts file at the root of the repository.
export default defineConfig({
  // The browser tests use these entries. Without this list, Vite optimizes
  // them during a test run and loads React two times.
  optimizeDeps: {
    include: [
      'react',
      'react/jsx-dev-runtime',
      'react-dom/client',
      'react-dom/server',
    ],
  },
  pack: {
    attw: {level: 'error', profile: 'esm-only'},
    // The package is a client module for React Server Components.
    banner: {js: "'use client'"},
    dts: true,
    entry: ['src/index.ts'],
    exports: true,
    format: ['esm'],
    outDir: 'dist/lib',
    platform: 'neutral',
    // `strict` makes publint warnings fail the build.
    publint: {level: 'suggestion', strict: true},
    tsconfig: 'tsconfig.lib.json',
  },
  publicDir: 'dev/public',
  test: {
    projects: [
      {
        extends: true,
        test: {
          browser: browsers('browser'),
          include: ['tests/browser/**/*.test.{ts,tsx}'],
          name: 'browser',
        },
      },
      // Each story is also a test. Its `play` function has the assertions.
      // After each story, Argos makes a screenshot in screenshots/. In CI,
      // Argos compares the screenshots with the screenshots of the base branch.
      {
        extends: true,
        plugins: [
          storybookTest({configDir: 'dev/storybook'}),
          argosVitestPlugin({uploadToArgos: process.env.CI === 'true'}),
        ],
        test: {browser: browsers('storybook'), name: 'storybook'},
      },
    ],
    // The Storybook plugin sets the project root to dev/. Thus, use an
    // absolute path.
    setupFiles: [
      decodeURIComponent(new URL('tests/setup.ts', import.meta.url).pathname),
    ],
  },
})
