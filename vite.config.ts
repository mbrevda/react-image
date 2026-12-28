import {argosVitestPlugin} from '@argos-ci/storybook/vitest-plugin'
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

// The cache of a test task. A change to a variable in `env`, or to a file that
// the tests loaded, runs the tests again. The tests write to the two folders in
// `input`, which a new checkout does not have. Vitest and Argos use the
// variables in `untrackedEnv` to identify the CI job.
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
    bracketSpacing: false,
    embeddedLanguageFormatting: 'auto',
    // Pullfrog owns pullfrog.yml. release-please writes CHANGELOG.md and the
    // manifest in its own format.
    ignorePatterns: [
      '.github/workflows/pullfrog.yml',
      '.release-please-manifest.json',
      'packages/react-image/CHANGELOG.md',
      'packages/site/.astro/**',
    ],
    jsxSingleQuote: true,
    objectWrap: 'collapse',
    printWidth: 80,
    semi: false,
    singleQuote: true,
    sortImports: {
      groups: [
        ['type-import', 'value-builtin', 'value-external'],
        ['type-internal', 'value-internal'],
        [
          'type-parent',
          'type-sibling',
          'type-index',
          'value-parent',
          'value-sibling',
          'value-index',
        ],
        'unknown',
      ],
      newlinesBetween: false,
    },
  },
  lint: {
    categories: {
      correctness: 'error',
      perf: 'error',
      restriction: 'error',
      style: 'error',
    },
    env: {browser: true, builtin: true},
    ignorePatterns: [
      '**/dist/**',
      'packages/react-image/dev/public/**',
      'packages/site/.astro/**',
      'storybook-static/**',
    ],
    // The brace policy is in a local plugin, not in `eslint/curly`. See
    // packages/oxlint-plugin-braces. The oxlint JS plugin API is alpha.
    jsPlugins: ['./packages/oxlint-plugin-braces/src/index.ts'],
    options: {
      reportUnusedDisableDirectives: 'error',
      respectEslintDisableDirectives: false,
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      // Only the config files, the Node tests and the docs checks run in Node.
      {
        files: [
          '**/vite.config.ts',
          'packages/oxlint-plugin-braces/**',
          'packages/site/astro.config.ts',
          'packages/site/scripts/**',
          'packages/*/tests/node/**',
        ],
        rules: {'import/no-nodejs-modules': 'off'},
      },
      {
        files: ['*.jsx', '*.tsx'],
        rules: {
          'react/jsx-max-depth': 'off',
          'react/jsx-props-no-spreading': 'off',
          'unicorn/filename-case': ['error', {case: 'pascalCase'}],
        },
      },
      {files: ['**/*.d.ts'], rules: {'import/unambiguous': 'off'}},
      {
        // Storybook finds the stories and the config by their file names.
        files: [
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
          'packages/react-image/tests/browser/**',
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
    plugins: [
      'eslint',
      'typescript',
      'react',
      'oxc',
      'import',
      'jsdoc',
      'promise',
      'unicorn',
    ],
    rules: {
      'arrow-body-style': ['error', 'as-needed'],
      'braces/chain-requires-braces': 'error',
      'braces/multi-or-nest': 'error',
      'braces/no-lone-declaration': 'error',
      'eslint/capitalized-comments': 'off',
      'eslint/curly': 'off',
      'eslint/func-style': [
        'error',
        'declaration',
        {allowArrowFunctions: true},
      ],
      'eslint/id-length': 'off',
      'eslint/init-declarations': 'off',
      'eslint/max-params': 'off',
      'eslint/max-statements': 'off',
      'eslint/no-console': 'off',
      'eslint/no-continue': 'off',
      'eslint/no-nested-ternary': 'off',
      'eslint/no-restricted-imports': [
        'error',
        {patterns: [{regex: String.raw`^\.\.?/`}]},
      ],
      'eslint/no-ternary': 'off',
      'eslint/no-undefined': 'off',
      'eslint/one-var': 'off',
      'eslint/prefer-named-capture-group': 'off',
      'eslint/sort-imports': ['error', {ignoreDeclarationSort: true}],
      'import/consistent-type-specifier-style': 'off',
      'import/extensions': ['error', {ignorePackages: true}],
      'import/no-cycle': 'error',
      'import/no-default-export': 'off',
      'import/no-named-export': 'off',
      'import/prefer-default-export': 'off',
      'oxc/no-async-await': 'off',
      'oxc/no-map-spread': 'off',
      'oxc/no-optional-chaining': 'off',
      'oxc/no-rest-spread-properties': 'off',
      'promise/prefer-await-to-callbacks': 'off',
      'promise/prefer-await-to-then': 'off',
      'react/forbid-component-props': 'off',
      'react/immutability': 'error',
      'react/jsx-filename-extension': [
        'error',
        {allow: 'as-needed', extensions: ['.jsx', '.tsx']},
      ],
      'react/jsx-no-literals': 'off',
      'react/no-multi-comp': 'off',
      'react/preserve-manual-memoization': 'error',
      'react/purity': 'error',
      'react/refs': 'error',
      'react/rules-of-hooks': 'error',
      'react/set-state-in-effect': 'error',
      'react/set-state-in-render': 'error',
      'react/static-components': 'error',
      'react/use-memo': 'error',
      'typescript/consistent-type-definitions': ['error', 'type'],
      'typescript/no-import-type-side-effects': 'error',
      'typescript/no-magic-numbers': ['off'],
      'typescript/prefer-regexp-exec': 'off',
      'typescript/promise-function-async': 'off',
      'unicorn/catch-error-name': ['error', {name: 'err'}],
      'unicorn/filename-case': ['error', {case: 'camelCase'}],
      'unicorn/no-null': 'off',
      'unicorn/switch-case-braces': ['error', 'avoid'],
    },
  },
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
  // CI runs the browser tests through these tasks. `vp run` skips a task and
  // replays its result when no file that the tests loaded has changed.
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
