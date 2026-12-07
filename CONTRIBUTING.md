# Contributing to React Image

You can contribute to `react-image` in these ways:

- Reporting a bug
- Discussing the current state of the code
- Submitting a fix
- Proposing new features

## Reporting Bugs

You encountered a bug? Report it by [opening a new issue](https://github.com/mbrevda/react-image/issues) on repository!

## Proposing Changes

Pull requests are the best way to propose changes to the codebase and contribute. Follow this guide to send your PR:

1. Fork the repo, clone it and create your branch from `master`.
2. Commit the changes in created branch.
3. [Submit a pull request (referencing the issue)!](https://github.com/mbrevda/react-image/pulls)

## Development

This repository uses [Vite+](https://viteplus.dev) (the `vp` command). Use Node 26.

1. Install the dependencies: `npm i`.
2. Make the types of the docs site: `npx astro sync --root packages/site`.
3. Install the test browsers one time: `npx playwright install chromium firefox webkit`. Or, to use a Chrome that is installed, set `CHROME_PATH` to the Chrome program, and install only `firefox webkit`. On macOS, the path is `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
4. Start the docs site and the test cases: `npm run dev`. Then open <http://localhost:4321>. Storybook with the test cases is at <http://localhost:6006>.
5. Run all tests: `npm test`.
6. Build the package, the docs site and the test cases: `npm run build`. The package is in `dist/react-image`. The site is in `dist/site`.

Run all commands from the root of the repository. The root `package.json` has all the scripts.

### Packages

The repository is an npm workspace. The packages are in `packages`:

- `react-image`: the library. Only this package goes to npm.
- `site`: the docs site.
- `agent-docs`: the glossary and the decision records, for agents.
- `oxlint-plugin-braces`: the lint rules for braces.

All tests of the library are in `packages/react-image/tests`. The code in `packages/react-image/dev` is not part of the package, and it is not a test.

- `tests/node`: tests for the Node test runner (`node:test`).
- `tests/browser`: Vitest tests that run in Chromium, Firefox and WebKit.
- `tests/cases`: the test cases. Refer to [Test cases](#test-cases).
- `tests/fixtures`: images and helpers that the tests use.

### Docs site

The docs site is in `packages/site`. It uses [Astro Starlight](https://starlight.astro.build). The pages are in `packages/site/src/content/docs`.

`npm run dev` starts the site and Storybook. In development, the "Test cases" link goes to Storybook.

The site uses the library source in `packages/react-image/src`, not the npm package. The playground (`packages/site/src/components/Playground.tsx`) uses the same service worker as the test cases.

Write the docs in [ASD-STE100 Simplified Technical English](https://www.asd-ste100.org).

### Test cases

The test cases are Storybook stories in `packages/react-image/tests/cases/*.stories.tsx`. Each story is also a test, in Chromium, Firefox and WebKit. The `play` function of the story has the assertions.

A service worker (`packages/react-image/dev/public/sw.js`) changes some image requests:

- A URL with `?delay=<ms>` loads after the delay.
- A URL with `?fail` fails.

Use `delayed()` and `broken()` from `tests/cases/serviceWorker.ts` to make these URLs. Use `fresh()` to give each story its own URLs. The browser cache and the library cache keep a result for the full life of the page. Thus, the stories add the run number (`inRun()` and `sourcesInRun()`), and a story that renders again loads again.

### Screenshot tests

After each story test, [Argos](https://argos-ci.com) makes a screenshot of the story. Git does not keep the screenshots.

In CI, the `test` job sends the screenshots to Argos. Argos compares them with the screenshots of the base branch, and it shows the differences on the pull request. To accept a change, approve it in Argos.

On your computer, the screenshots go to `screenshots/`, and nothing is sent.

### Format, lint and type check

- To find problems, run `npm run check`. This command does a check of the format, the lint rules and the types.
- To correct the format and the problems that have an automatic fix, run `npm run check:fix`.
- The format, lint, build and test settings for all packages are in the root `vite.config.ts`. The rules for braces are in `packages/oxlint-plugin-braces`.
- The `README.md` and `LICENSE` files are at the root. `vp pack` copies them into `dist/react-image`.
- `vp pack` writes the `package.json` file of `dist/react-image` from `packages/react-image/package.json`. Do not add an `exports` map to `packages/react-image/package.json`.
- Publish from `dist/react-image`, for example `npm publish ./dist/react-image`. `packages/react-image/package.json` is private. Thus, npm cannot publish the source folder by mistake.

`npm i` installs a Git pre-commit hook automatically, with no output. The hook runs `vp check --fix` on the staged files. To stop the hook in your clone, run `npx vp hooks disable`.

### Prose

The voice for docs, comments, commits, and pull requests is set in [`PROSE.md`](PROSE.md) and checked by [Vale](https://vale.sh) against the rules in `.vale.ini`. Vale is optional on a local computer. On macOS it is installed with `brew install vale`, and other systems are covered in the [Vale installation guide](https://vale.sh/docs/install).

- `npm run lint:prose` checks every Markdown file and the comments in `packages/*/src/`.
- The pre-commit hook checks the staged files and prints the findings without stopping the commit. Without Vale, the hook skips the check.
- CI checks each pull request and its title, and shows the findings on the pull request. For now, a finding does not fail the job.
- The Prose workflow, `dev/lintProse.sh` and `dev/setupPullfrog.sh` pin the Vale version in `VALE_VERSION`, and Renovate updates all three pins. `npm run lint:prose` warns when the installed Vale differs from the pin.
- The post-checkout hook in the Pullfrog console runs `dev/setupPullfrog.sh`, which installs the pinned Vale and the dependencies of the pull request head.
- Names that Vale flags as misspelled are added to `.vale/styles/config/vocabularies/ReactImage/accept.txt`.
- The `prose-review` and `pr` agent skills come from [`@mbrevda/agent-skills`](https://github.com/mbrevda/agent-skills). `npm i` links them into `.agents/skills`.

## License

`react-image` is available under the MIT License
