# Instructions for agents

## Domain language

Read `packages/agent-docs/GLOSSARY.md` before you write code, docs or comments. Use its terms, with the same capital letters. When a term changes, update the glossary in the same change.

The decision records are in `packages/agent-docs/adr`. Read the related record before you change the behavior that it explains. Write a new record only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.

## Prose

Read `PROSE.md` before writing docs, comments, commit messages, pull requests, or GitHub replies.

The docs are written for working React developers, who already know components, hooks, Suspense, and error boundaries, so they explain image loading rather than React. Older text in Simplified Technical English is rewritten in the `PROSE.md` voice whenever it changes.

`npm run lint:prose` runs [Vale](https://vale.sh) when it is installed, and CI runs the same check on every pull request.

## Checks

Before you push, run the checks in `CONTRIBUTING.md`: `npx vp check`, `npm test` and `npm run build`. All of them must pass.

`vp pack` builds the published package in `dist/react-image`. Git ignores this folder. Pack and publish only from it.

## Your computer

Ask the user before you install software outside the repository, for example `npx playwright install`. To test in Chromium without a download, set `CHROME_PATH` to the Chrome that is installed.

In a linked git worktree, install with `VP_GIT_HOOKS=0 npm install --ignore-scripts`. This applies to each linked worktree, also a worktree in the folder of the main repository. A usual install sets `core.hooksPath` in the `.git/config` that all worktrees share. Because `--ignore-scripts` also skips the agent skills, a linked worktree runs `npx skills sync -y -a claude-code` after the install.

## Pull requests and reviews

- Write pull request titles and descriptions with the `pr` skill in `.agents/skills`.
- Use the Conventional Commits format for the pull request title and commit messages. A squash merge uses the title as the commit message, and release-please reads it.
- Pin each GitHub action to a commit SHA, with the version in a comment. Set `persist-credentials: false` on each checkout.
- Pullfrog makes `.github/workflows/pullfrog.yml`. Change that file only through Pullfrog.
- Examine each finding from Pullfrog or a different AI reviewer against the code. Apply only the correct findings. For the other findings, reply with the reason.
- Answer a question where it was asked, either in chat or in the comments on the pull request or issue. Post the status and summary of work on a pull request or issue in its comments.
- The maintainer merges pull requests.
