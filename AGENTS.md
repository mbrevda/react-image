# Instructions for agents

## Domain language

Read `GLOSSARY.md` before you write code, docs or comments. Use its terms, with the same capital letters. When a term changes, update `GLOSSARY.md` in the same change.

The decision records are in `docs/adr`. Read the related record before you change the behavior that it explains. Write a new record only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.

## Prose

Read `PROSE.md` before writing docs, comments, commit messages, pull requests, or GitHub replies.

The docs are written for working React developers, who already know components, hooks, Suspense, and error boundaries, so they explain image loading rather than React. Older text in Simplified Technical English is rewritten in the `PROSE.md` voice whenever it changes.

`npm run lint:prose` runs [Vale](https://vale.sh) when it is installed, and CI runs the same check on every pull request.

## Checks

Before you push, run the checks in `CONTRIBUTING.md`: `npx vp check`, `npm test` and `npm run build`. All of them must pass.

`vp pack` writes the `exports` map to `package.json`. Commit that change. CI fails when the committed file is different.

## Your computer

Ask the user before you install software outside the repository, for example `npx playwright install`. To test in Chromium without a download, set `CHROME_PATH` to the Chrome that is installed.

In a linked git worktree, install with `VP_GIT_HOOKS=0 npm install --ignore-scripts`. This applies to each linked worktree, also a worktree in the folder of the main repository. A usual install sets `core.hooksPath` in the `.git/config` that all worktrees share. Because `--ignore-scripts` also skips the agent skills, a linked worktree runs `npx skills sync -y -a claude-code` after the install.

## Pull requests and reviews

- Write pull request titles and descriptions with the `pr` skill in `.agents/skills`.
- Use the Conventional Commits format for the pull request title and commit messages. A squash merge uses the title as the commit message, and release-please reads it.
- Pin each GitHub action to a commit SHA, with the version in a comment. Set `persist-credentials: false` on each checkout.
- `.github/workflows/pullfrog.yml` checks out the pull request and installs Vale and the dependencies before the Pullfrog agent starts. Keep these steps when Pullfrog changes its template.
- Examine each finding from Pullfrog or a different AI reviewer against the code. Apply only the correct findings. For the other findings, reply with the reason.
- Put status, answers and summaries in comments on the pull request or the issue.
- The maintainer merges pull requests.
