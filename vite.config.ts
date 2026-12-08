import {defineConfig} from 'vite-plus'

// The format and lint settings for all packages. The settings for the
// library build and the tests are in packages/react-image/vite.config.ts.
export default defineConfig({
  fmt: {
    bracketSpacing: false,
    embeddedLanguageFormatting: 'auto',
    // Pullfrog owns this file. CHANGELOG.md is written by release tooling.
    ignorePatterns: [
      '.github/workflows/pullfrog.yml',
      'packages/react-image/CHANGELOG.md',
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
      // Only the config files and the Node tests run in Node.
      {
        files: [
          '**/vite.config.ts',
          'packages/oxlint-plugin-braces/**',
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
  staged: {
    '*': 'vp check --fix',
    // The prose check prints findings without stopping the commit.
    '*.{md,ts,tsx}': 'sh dev/lintProse.sh --no-exit',
  },
})
