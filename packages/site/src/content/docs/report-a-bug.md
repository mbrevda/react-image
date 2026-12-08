---
title: Report a bug
description: How to report a bug in react-image.
---

1. Open the [playground](/playground/).
2. Set the Sources and the options that show the problem.
3. Click **Report a bug**. A new GitHub issue opens. It has the playground link, a test case, and the versions.
4. Write the problem: what occurs, and what must occur.
5. Send the issue.

If the playground cannot show the problem, [open a new issue](https://github.com/mbrevda/react-image/issues/new?template=bug.yml). Write the steps in the form.

## Write a test

"Copy as test case" writes a browser test. To run it:

1. Put the test in `packages/react-image/tests/browser/` in a clone of the repo. Use a file name that ends with `.test.tsx`.
2. The test imports `red` from `packages/react-image/tests/fixtures/red.ts`. Change the Source URLs to `red`, for example `src={[red]}`. Tests in `packages/react-image/tests/browser/` do not use the service worker. Thus, `?delay` and `?fail` do not operate there. To make a slow or broken Source, use a function Source that waits or rejects.
3. Run `npm test`.

A pull request with a failing test lets us find the bug fast.
