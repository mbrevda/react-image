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
2. Install the test browser one time: `npx playwright install chromium`. Or, to use a Chrome that is installed, set `CHROME_PATH` to the Chrome program. On macOS, the path is `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
3. Start the development page: `npm run dev`.
4. Run all tests: `npm test`.
5. Build the development page and the package: `npm run build`.

Tests that have the name `*.browser.test.tsx` run in a real browser. All other tests run in Node.

## License

`react-image` is available under the MIT License
