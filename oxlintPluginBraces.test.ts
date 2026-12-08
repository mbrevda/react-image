import {RuleTester} from 'vite-plus/lint/plugins-dev'
import {describe, test} from 'vite-plus/test'
// The plugin is outside `src`, so it has no package import.
// oxlint-disable-next-line eslint/no-restricted-imports
import plugin from './oxlintPluginBraces.ts'

// RuleTester makes the tests at the top level of the file.
// oxlint-disable vitest/require-hook

RuleTester.describe = describe
RuleTester.it = test

const tester = new RuleTester()
type Rule = Parameters<typeof tester.run>[1]
const rule = (name: keyof typeof plugin.rules): Rule =>
  plugin.rules[name] as unknown as Rule

tester.run('multi-or-nest', rule('multi-or-nest'), {
  invalid: [
    {
      code: 'if (a) {\n  b()\n}',
      errors: [{message: "Unnecessary braces after 'if'."}],
      output: 'if (a) b()',
    },
    {
      code: 'if (a)\n  b()',
      errors: [{message: "Expected braces after 'if'."}],
      output: 'if (a)\n  {b()}',
    },
  ],
  valid: [
    'if (a) b()',
    // `if (a) const x = 1` is a syntax error, so this rule does not remove
    // the braces. The no-lone-declaration rule reports this code.
    'if (a) {\n  const x = 1\n}',
    'if (a) {\n  function f() {}\n}',
    // The braces keep the comment.
    'if (a) {\n  // a comment\n  b()\n}',
    // oxfmt gives a wide character two columns. Without the braces, the line
    // can be too long for oxfmt.
    "if (a) {\n  b('あいうえお')\n}",
    // `do b() while (a)` without a semicolon is a syntax error.
    'do {\n  b()\n} while (a)',
  ],
})

tester.run('chain-requires-braces', rule('chain-requires-braces'), {
  invalid: [
    {
      code: 'if (a) b()\nelse c()',
      errors: [
        {message: 'Branch of an if/else chain must be wrapped in braces.'},
        {message: '`else` body of an if/else chain must be wrapped in braces.'},
      ],
      output: 'if (a) {b()}\nelse {c()}',
    },
    {
      code: 'if (a) {\n  b()\n} else if (c) d()',
      errors: [
        {message: 'Branch of an if/else chain must be wrapped in braces.'},
      ],
      output: 'if (a) {\n  b()\n} else if (c) {d()}',
    },
    {
      // The first `else` is part of the nested `if`.
      code: 'if (a)\n  if (b) {\n    c()\n  } else {\n    d()\n  }\nelse {\n  e()\n}',
      errors: [
        {message: 'Branch of an if/else chain must be wrapped in braces.'},
      ],
      output:
        'if (a)\n  {if (b) {\n    c()\n  } else {\n    d()\n  }}\nelse {\n  e()\n}',
    },
  ],
  valid: [
    'if (a) {\n  b()\n} else {\n  c()\n}',
    'if (a) {\n  b()\n} else if (c) {\n  d()\n}',
    // A lone `if` is not a chain.
    'if (a) b()',
  ],
})

tester.run('no-lone-declaration', rule('no-lone-declaration'), {
  invalid: [
    'if (a) {\n  const x = 1\n}',
    // `no-unused-vars` does not report a name that starts with `_`.
    'if (a) {\n  const _x = 1\n}',
    'if (a) {\n  function f() {}\n}',
    'if (a) {\n  b()\n} else {\n  let x = 1\n}',
    'for (const item of items) {\n  const x = item\n}',
    'do {\n  class C {}\n} while (a)',
  ].map((code) => ({
    code,
    errors: [
      {
        message:
          'This body holds only a declaration. No code can use it, so remove it.',
      },
    ],
  })),
  valid: [
    'if (a) {\n  const x = 1\n  b(x)\n}',
    // `using` disposes of its value at the end of the block.
    'if (a) {\n  using x = open()\n}',
    'if (a) {\n  await using x = open()\n}',
    // Only the body of an if or a loop.
    '{\n  const x = 1\n}',
    'function f() {\n  const x = 1\n}',
  ],
})
