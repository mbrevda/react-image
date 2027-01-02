# Contributing to React Image

Bugs are reported in [GitHub issues](https://github.com/mbrevda/react-image/issues), preferably from the playground on the docs site, which attaches a reproduction and a test case. Changes are proposed as pull requests against `master` from a fork, with a reference to the issue they fix.

## Development

The repository uses [Vite+](https://viteplus.dev) (the `vp` command) and Node 26. Every script runs from the root `package.json`.

1. Install the dependencies.

   ```sh
   npm i
   ```

2. Generate the types of the docs site.

   ```sh
   npx astro sync --root packages/site
   ```

3. Install the test browsers once.

   ```sh
   npx playwright install chromium firefox webkit
   ```

   With `CHROME_PATH` set to an installed Chrome, only `firefox webkit` are needed. On macOS, that path is `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.

4. Start the docs site at <http://localhost:4321> and Storybook with the test cases at <http://localhost:6006>.

   ```sh
   npm run dev
   ```

5. Run the tests.

   ```sh
   npm test
   ```

6. Build the package into `dist/react-image`, and the docs site with the test cases into `dist/site`.

   ```sh
   npm run build
   ```

### Packages

The repository is an npm workspace with three packages in `packages`, and only `react-image` is published to npm.

| Package       | Contents                              |
| ------------- | ------------------------------------- |
| `react-image` | The library                           |
| `site`        | The docs site                         |
| `agent-docs`  | The glossary and the decision records |

The library tests are in `packages/react-image/tests`.

| Folder           | Contents                                               |
| ---------------- | ------------------------------------------------------ |
| `tests/node`     | Tests for the Node test runner (`node:test`)           |
| `tests/browser`  | Vitest tests that run in Chromium, Firefox, and WebKit |
| `tests/cases`    | The [test cases](#test-cases)                          |
| `tests/fixtures` | Images and helpers for the tests                       |

The code in `packages/react-image/dev` is development tooling, and is neither published nor a test.

### Docs site

The docs site in `packages/site` is built with [Astro Starlight](https://starlight.astro.build), and its pages are in `packages/site/src/content/docs`. It imports the library source from `packages/react-image/src`, not the npm package. The playground in `packages/site/src/components/Playground.tsx` uses the same service worker as the test cases. In development, the "Test cases" link opens Storybook.

The pages fall into four sections: quick starts in `start`, concepts in `learn`, task recipes in `guides`, and one entry for each export in `reference`. These checks keep them true to the code:

- `npm run check:examples` type-checks each code block in the site pages and `UPGRADE.md` against the library source. Each block is written to `packages/site/.examples/` as its own module. Blocks in `sh`, `text`, or `diff` are skipped, and a block in any other language, or with no language, fails the check.
- `npm run build` runs `npm run check:site` on the built site. It fails when an export has no Reference entry, when an entry names no export or has no link to a Learn page, and when an export name in inline code on a quick start, Learn, or Guide page does not link to its entry.
- The same check fails when a URL in `packages/site/urls.txt` no longer resolves. It adds each new page and heading to that file, and CI fails when the committed `urls.txt` is out of date. A moved page or heading keeps its old URL alive with a redirect in `astro.config.ts`.
- The [starlight-links-validator](https://github.com/HiDeoo/starlight-links-validator) plugin fails the build on a broken internal link or anchor.

The changelog pages are generated from `packages/react-image/CHANGELOG.md` by the [starlight-changelogs](https://github.com/HiDeoo/starlight-changelogs) plugin. `check:site` leaves the changelog pages out of `urls.txt`, because each release adds pages and would make the committed file out of date.

A Reference entry is an h2 that holds only the export name in inline code, such as `` ## `ImgProps` ``, and the export name becomes its anchor. Its first code block declares the signature, followed by a collapsed type-level check that fails when the declaration differs from the export.

CI deploys the site to Cloudflare Workers, as configured in `wrangler.jsonc`. A push to `master` updates the production site, and a push to any other branch uploads a Preview, which is linked as a deployment on the pull request. Each Preview is served with an `X-Robots-Tag: noindex` header, so search engines leave it out of their results. In production, `packages/react-image/dev/public/_headers` sets the same header only on the test cases, the changelog page of each version, and the Markdown files. A fork does not have the Cloudflare account variable, so a push from a fork deploys nothing.

Page URLs have no trailing slash, except `/cases/`, because Storybook loads its files by relative path.

The [starlight-md-txt](https://github.com/max-ostapenko/starlight-md-txt) plugin writes a Markdown copy of each docs page, such as `/start/img.md`. For a request with `Accept: text/markdown`, a rewrite rule in the Cloudflare dashboard adds `.md` to any path that has no dot and no trailing slash. Where the resulting path has no file, such as `/cases.md`, `packages/react-image/dev/public/_redirects` maps it to a page that exists. `/llms.txt`, generated by `packages/site/src/pages/llms.txt.ts`, gives agents an index of the Markdown pages.

Each push also publishes a preview package to [pkg.pr.new](https://pkg.pr.new), with the version `0.0.0-<commit SHA>`, and the pull request gets a deployment that links to it. No package is published for a fork or for a `renovate/**` branch.

### Test cases

The test cases are Storybook stories in `packages/react-image/tests/cases/*.stories.tsx`. Each story also runs as a test in Chromium, Firefox, and WebKit, with its assertions in the `play` function.

A service worker in `packages/react-image/dev/public/sw.js` changes two kinds of image request:

- A URL with `?delay=<ms>` loads after the delay.
- A URL with `?fail` fails.

`delayed()` and `broken()` in `tests/cases/serviceWorker.ts` make these URLs, and `fresh()` gives each story its own URLs. The browser cache and the library cache keep a result for the life of the page, so `inRun()` and `sourcesInRun()` add a run number to each URL, and a story that renders again loads again.

### Screenshot tests

[Argos](https://argos-ci.com) takes a screenshot of each story after its test; Git does not keep them. In CI, the `test` job sends them to Argos, which compares them with the base branch and shows the differences on the pull request, where a reviewer approves each changed screenshot. Locally, the screenshots are written to `screenshots/` and not sent.

### Format, lint, and type check

`npm run check` checks the format, the lint rules, and the types, and `npm run check:fix` applies the automatic fixes. The settings for all packages are in the root `vite.config.ts`, which extends the shared settings from [`@mbrevda/tooling-configs`](https://github.com/mbrevda/tooling-configs).

`npm i` installs a Git pre-commit hook that runs `vp check --fix` on the staged files, with no output. `npx vp hooks disable` turns it off in a clone.

### Publishing

`vp pack` builds `dist/react-image`, writing its `package.json` from `packages/react-image/package.json` and copying `README.md` and `LICENSE` from the root. The `exports` map is generated, so `packages/react-image/package.json` has none. The package is published from the build folder, for example with `npm publish ./dist/react-image`, and `packages/react-image/package.json` is private, so the source folder cannot be published by mistake.

### Prose

The voice for docs, comments, commits, and pull requests is set in [`PROSE.md`](PROSE.md) and checked by [Vale](https://vale.sh) against the rules in `.vale.ini`. Vale is optional locally. On macOS it is installed with `brew install vale`, and other systems are covered in the [Vale installation guide](https://vale.sh/docs/install).

- `npm run lint:prose` checks every Markdown file and the comments in `packages/*/src/`.
- The pre-commit hook checks the staged files and prints the findings without stopping the commit, and skips the check when Vale is not installed.
- CI checks each pull request and its title, and shows the findings on the pull request. For now, a finding does not fail the job.
- The Prose workflow, `dev/lintProse.sh`, and `dev/setupPullfrog.sh` pin the Vale version in `VALE_VERSION`, and Renovate updates all three pins. `npm run lint:prose` warns when the installed Vale differs from the pin.
- The post-checkout hook in the Pullfrog console runs `dev/setupPullfrog.sh`, which installs the pinned Vale and the dependencies of the pull request head.

Names that Vale flags as misspelled go in `.vale/styles/config/vocabularies/ReactImage/accept.txt`. The `prose-review` and `pr` agent skills come from [`@mbrevda/agent-skills`](https://github.com/mbrevda/agent-skills), and `npm i` links them into `.agents/skills`.

## Releases

The title of a pull request must use the [Conventional Commits](https://www.conventionalcommits.org) format. For example: `fix: Img shows the Loader again after src changes`. A CI check examines the title. A squash merge uses the title as the commit message.

release-please puts these types in the changelog:

- `feat`: a new function. The next version is a minor version.
- `fix`: a change that corrects a problem. The next version is a patch version.
- `perf`: a change that makes the code faster. The next version is a patch version.
- `revert`: a change that removes a change that you made before. The next version is a patch version.

Use `docs`, `test`, `ci`, `build`, `refactor`, `style` or `chore` for other changes. release-please does not put these types in the changelog.

For a change that is not compatible with the present version, add `!` after the type (for example `feat!:`). The next version is then a major version.

Each push to `master` opens or updates a release pull request from [release-please](https://github.com/googleapis/release-please), with the next version number and the new changelog entries. The pull request is opened with `GITHUB_TOKEN`, so CI does not run on it. Merging it makes the Git tag and the GitHub release, and then publishes the package to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored.

A failed publish is retried by running the "Release" workflow manually with the release tag, such as `v5.0.0`, as the `tag` input.

## License

React Image is available under the MIT License.
