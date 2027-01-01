import {argosVitestPlugin} from '@argos-ci/storybook/vitest-plugin'
import format from '@mbrevda/tooling-configs/oxfmt'
import {base, mergeConfigs, react} from '@mbrevda/tooling-configs/oxlint'
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin'
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {type UserConfig, defineConfig} from 'vite-plus'
import {playwright} from 'vite-plus/test/browser-playwright'

declare const process: {argv: string[]; env: Record<string, string | undefined>}

// The folder of the library, as an absolute path. Some plugins change the
// project root. An absolute path does not change with the root.
const lib = decodeURIComponent(
  new URL('packages/react-image', import.meta.url).pathname,
)
const site = decodeURIComponent(
  new URL('packages/site', import.meta.url).pathname,
)

// `vp pack` builds the published package into this git-ignored folder.
// `npm publish` operates from this folder.
const pkgDir = decodeURIComponent(
  new URL('dist/react-image', import.meta.url).pathname,
)

// tsdown reads package.json from `cwd` before the build. This plugin puts a
// copy of the library package.json in `pkgDir` before tsdown reads it. The
// copy has no fields for development. tsdown adds the exports map to it.
const devFields = new Set([
  'devDependencies',
  'exports',
  'files',
  'imports',
  'private',
  'scripts',
])
const stagePackageJson = {
  name: 'stage-package-json',
  tsdownConfig(): void {
    const source: Record<string, unknown> = JSON.parse(
      readFileSync(`${lib}/package.json`, 'utf8'),
    )
    const manifest = Object.fromEntries(
      Object.entries(source).filter(([field]) => !devFields.has(field)),
    )
    rmSync(pkgDir, {force: true, recursive: true})
    mkdirSync(pkgDir, {recursive: true})
    writeFileSync(
      `${pkgDir}/package.json`,
      `${JSON.stringify(manifest, null, 2)}\n`,
    )
  },
}

type BrowserConfig = NonNullable<NonNullable<UserConfig['test']>['browser']>

// To use a Chrome that is installed, set CHROME_PATH. Then Playwright does not
// need its own Chromium. The flags make text the same on each computer.
const chromium = {
  launchOptions: {
    args: ['--disable-lcd-text', '--font-render-hinting=none'],
    executablePath: process.env.CHROME_PATH,
  },
}

// `PLAYWRIGHT_SERVER` is the address of the Playwright server in the CI
// container that runs Firefox and WebKit. When it is not set, both browsers
// start locally.
const wsEndpoint = process.env.PLAYWRIGHT_SERVER
const firefoxAndWebkit = wsEndpoint ? {connectOptions: {wsEndpoint}} : {}

// The tests run again when a variable in `env` or a file that they loaded
// changes. `input` leaves out the two folders that the tests write to, because a
// new checkout does not have them. Vitest and Argos use the variables in
// `untrackedEnv` to identify the CI job.
const testCache = {
  env: ['CHROME_PATH', 'PLAYWRIGHT_SERVER'],
  input: [
    {auto: true},
    '!screenshots/**',
    '!packages/react-image/node_modules/**',
  ],
  untrackedEnv: ['ACTIONS_ID_TOKEN_REQUEST_*', 'GITHUB_*'],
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
      provider: playwright(
        browser === 'chromium' ? chromium : firefoxAndWebkit,
      ),
    })),
    provider: playwright(),
  }
}

// The settings for all packages: format, lint, build and tests.
export default defineConfig({
  fmt: {
    ...format,
    // Pullfrog owns pullfrog.yml. release-please writes CHANGELOG.md and the
    // manifest in its own format.
    ignorePatterns: [
      '.github/workflows/pullfrog.yml',
      '.release-please-manifest.json',
      'packages/react-image/CHANGELOG.md',
      'packages/site/.astro/**',
    ],
  },
  lint: mergeConfigs(base, react, {
    env: {browser: true},
    ignorePatterns: [
      '**/dist/**',
      'packages/react-image/dev/public/**',
      'packages/site/.astro/**',
      'storybook-static/**',
    ],
    overrides: [
      // Only the config files, the Node tests and the docs checks run in Node.
      {
        files: [
          '**/vite.config.ts',
          'packages/site/astro.config.ts',
          'packages/site/scripts/**',
          'packages/*/tests/node/**',
        ],
        rules: {'import/no-nodejs-modules': 'off'},
      },
      {
        // Storybook finds the stories and the config by their file names. An
        // Astro component file is named after its tag, in Pascal case.
        files: [
          'packages/site/src/components/**/*.astro',
          'packages/react-image/tests/cases/**/*.stories.tsx',
          'packages/react-image/dev/storybook/**',
        ],
        rules: {
          'unicorn/filename-case': [
            'error',
            {cases: {camelCase: true, pascalCase: true}},
          ],
        },
      },
      {
        files: ['packages/*/tests/**/*.test.{ts,tsx}'],
        rules: {
          'eslint/no-empty-function': 'off',
          // A test file has the name of the module that it tests.
          'unicorn/filename-case': [
            'error',
            {cases: {camelCase: true, pascalCase: true}},
          ],
        },
      },
      // `test` and `describe` from `node:test` give a promise. The runner
      // waits for each test, thus the tests do not wait for these promises.
      {
        files: ['packages/*/tests/node/**'],
        rules: {'typescript/no-floating-promises': 'off'},
      },
      // The Node tests use `node:test`. Vitest runs the other tests.
      {
        files: [
          'packages/*/tests/browser/**',
          'packages/react-image/tests/cases/**/*.test.ts',
        ],
        plugins: ['vitest'],
        rules: {
          // Tests use `test`, also in `describe`, and string titles.
          'vitest/consistent-test-it': 'off',
          // Tests import `test` and `expect` from 'vite-plus/test'.
          'vitest/no-importing-vitest-globals': 'off',
          'vitest/prefer-called-times': 'off',
          'vitest/prefer-describe-function-title': 'off',
          'vitest/prefer-expect-assertions': 'off',
          // `toBe(false)` is stricter than `toBeFalsy()`.
          'vitest/prefer-to-be-falsy': 'off',
          'vitest/prefer-to-be-truthy': 'off',
          'vitest/require-hook': 'off',
          'vitest/require-mock-type-parameters': 'off',
          'vitest/require-test-timeout': 'off',
          'vitest/require-top-level-describe': 'off',
        },
      },
    ],
  }),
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
    // The plugin removes the old output. tsdown cannot clean `cwd`.
    clean: false,
    // npm reads README.md and LICENSE only from the package root.
    copy: [
      {
        from: [
          `${lib}/../../README.md`,
          `${lib}/../../LICENSE`,
          `${lib}/CHANGELOG.md`,
          `${lib}/UPGRADE.md`,
        ],
        to: pkgDir,
      },
    ],
    // tsdown writes the exports map and runs attw and publint in `cwd`.
    cwd: pkgDir,
    dts: true,
    entry: [`${lib}/src/index.ts`],
    exports: true,
    format: ['esm'],
    outDir: pkgDir,
    platform: 'neutral',
    plugins: [stagePackageJson],
    // `strict` makes publint warnings fail the build.
    publint: {level: 'suggestion', strict: true},
    tsconfig: `${lib}/tsconfig.lib.json`,
  },
  publicDir: `${lib}/dev/public`,
  // CI runs the browser and Storybook tests through these tasks. `vp run` skips a
  // task and replays its result when no file that the tests loaded has changed.
  run: {
    tasks: {
      'test:browser': {
        cache: testCache,
        command: 'vp test run --project "browser*"',
      },
      'test:storybook': {
        cache: testCache,
        command: 'vp test run --project "storybook*"',
      },
    },
  },
  staged: {
    '*': 'vp check --fix',
    // The prose check prints findings without stopping the commit.
    '*.{md,ts,tsx}': 'sh dev/lintProse.sh --no-exit',
  },
  test: {
    // The tests mostly wait for delayed images and need little CPU time, so more
    // workers run than Vitest's default of one fewer than the CPU count, which
    // gives three in CI.
    maxWorkers: 9,
    projects: [
      {
        extends: true,
        root: lib,
        test: {
          browser: browsers('browser'),
          include: ['tests/browser/**/*.test.{ts,tsx}'],
          name: 'browser',
        },
      },
      {
        extends: true,
        root: site,
        test: {
          browser: browsers('browser-site'),
          include: ['tests/browser/**/*.test.ts'],
          name: 'browser-site',
        },
      },
      // Each story is also a test. Its `play` function has the assertions.
      // After each story, Argos makes a screenshot in screenshots/. In CI,
      // Argos compares the screenshots with the screenshots of the base branch.
      {
        extends: true,
        plugins: [
          storybookTest({configDir: `${lib}/dev/storybook`}),
          argosVitestPlugin({uploadToArgos: false}),
        ],
        root: lib,
        test: {browser: browsers('storybook'), name: 'storybook'},
      },
    ],
    setupFiles: [`${lib}/tests/setup.ts`],
  },
})
