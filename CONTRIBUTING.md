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
2. Install the test browsers one time: `npx playwright install chromium firefox webkit`. Or, to use a Chrome that is installed, set `CHROME_PATH` to the Chrome program, and install only `firefox webkit`. On macOS, the path is `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
3. Start Storybook with the test cases: `npm run dev`. Then open <http://localhost:6006>.
4. Run all tests: `npm test`.
5. Build the package and the test cases: `npm run build`.

All tests are in `tests`. The code in `dev` is not part of the package, and it is not a test.

- `tests/node`: tests for the Node test runner (`node:test`).
- `tests/browser`: Vitest tests that run in Chromium, Firefox and WebKit.
- `tests/cases`: the test cases. Refer to [Test cases](#test-cases).
- `tests/fixtures`: images and helpers that the tests use.

### Test cases

The test cases are Storybook stories in `tests/cases/*.stories.tsx`. Each story is also a test, in Chromium, Firefox and WebKit. The `play` function of the story has the assertions.

A service worker (`dev/public/sw.js`) changes some image requests:

- A URL with `?delay=<ms>` loads after the delay.
- A URL with `?fail` fails.

Use `delayed()` and `broken()` from `tests/cases/serviceWorker.ts` to make these URLs. Use `fresh()` to give each story its own URLs. The browser cache and the library cache keep a result for the full life of the page. Thus, the stories add the run number (`inRun()` and `sourcesInRun()`), and a story that renders again loads again.

### Screenshot tests

`npm run test:screenshots` makes a screenshot of each story. Then it compares the screenshot with the baseline in `tests/cases/__screenshots__`.

Each operating system draws text and images in a different way. Thus, the committed baselines come from Linux only. To make new baselines, run the "Update screenshots" workflow on GitHub. Then download its artifact, and commit the files in `tests/cases/__screenshots__`.

On macOS and Windows, the tests make local baselines the first time, and the tests that have no baseline fail. After that, the tests compare the screenshots with these baselines. Git ignores these files.

### Format, lint and type check

- To find problems, run `npm run check`. This command does a check of the format, the lint rules and the types.
- To correct the format and the problems that have an automatic fix, run `npm run check:fix`.
- The format and lint settings are in `vite.config.ts`. The rules for braces are in `dev/oxlintPluginBraces.ts`.

`npm i` installs a Git pre-commit hook automatically, with no output. The hook runs `vp check --fix` on the staged files. To stop the hook in your clone, run `npx vp hooks disable`.

## License

`react-image` is available under the MIT License
