# Instructions for agents

## Domain language

Read `GLOSSARY.md` before you write code, docs or comments. Use its terms, with the same capital letters. When a term changes, update `GLOSSARY.md` in the same change.

The decision records are in `docs/adr`. Read the related record before you change the behavior that it explains. Write a new record only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.

## Prose

Read `PROSE.md` before you write docs, comments, commit messages, pull requests, or GitHub replies. It sets the voice for each kind of text.

The reader of the docs is a working React developer. They know components, hooks, Suspense, and error boundaries. Explain image loading, not React.

Some existing text is still in Simplified Technical English. Rewrite a passage in the `PROSE.md` voice when you change it.

`npm run lint:prose` checks the prose with [Vale](https://vale.sh), if Vale is installed. CI runs the same check on each pull request and reports the findings.

## Checks

Before you push, run the checks in `CONTRIBUTING.md`: `npx vp check`, `npm test` and `npm run build`. All of them must pass.

`vp pack` writes the `exports` map to `package.json`. Commit that change. CI fails when the committed file is different.

## Your computer

Ask the user before you install software outside the repository, for example `npx playwright install`. To test in Chromium without a download, set `CHROME_PATH` to the Chrome that is installed.

In a linked git worktree, install with `VP_GIT_HOOKS=0 npm install --ignore-scripts`. This applies to each linked worktree, also a worktree in the folder of the main repository. A usual install sets `core.hooksPath` in the `.git/config` that all worktrees share.

## Pull requests and reviews

- Use the Conventional Commits format for the pull request title and commit messages. A squash merge uses the title as the commit message, and release-please reads it.
- Pin each GitHub action to a commit SHA, with the version in a comment. Set `persist-credentials: false` on each checkout.
- Pullfrog makes `.github/workflows/pullfrog.yml`. Change that file only through Pullfrog.
- Examine each finding from Pullfrog or a different AI reviewer against the code. Apply only the correct findings. For the other findings, reply with the reason.
- Put status, answers and summaries in comments on the pull request or the issue.
- The maintainer merges pull requests.
