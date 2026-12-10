---
title: Report a bug
description: How to report a bug in react-image, with a playground link and a test case.
---

A bug report from the [playground](/playground/) carries a link that reproduces the bug, a browser test, and the versions.

1. Open the [playground](/playground/).
2. Set the Sources and the options that show the problem.
3. Click **Report a bug**, which opens a prefilled GitHub issue with the playground link, a test case, and the versions.
4. Describe what happens and what was expected.
5. Submit the issue.

A problem the playground cannot show goes in the [bug form](https://github.com/mbrevda/react-image/issues/new?template=bug.yml), with the steps that reproduce it.

## Run the test

**Copy as test case** writes a browser test, which runs in a clone of the repository.

1. Save the test in `packages/react-image/tests/browser/`, in a file whose name ends with `.test.tsx`.
2. Change the Source URLs to `red`, which the test imports from `packages/react-image/tests/fixtures/red.ts`, for example `src={[red]}`. The service worker does not run in these tests, so the `?delay` and `?fail` playground URL parameters have no effect, and a slow or broken Source becomes a function Source that waits or rejects.
3. Run `npm test`.
