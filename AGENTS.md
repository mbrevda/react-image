# Instructions for agents

## Domain language

Read `packages/agent-docs/GLOSSARY.md` before you write code, docs or comments. Use its terms, with the same capital letters. When a term changes, update the glossary in the same change.

The decision records are in `packages/agent-docs/adr`. Read the related record before you change the behavior that it explains. Write a new record only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.

## Simplified Technical English

Write all text that you commit or post in [ASD-STE100](https://www.asd-ste100.org) Simplified Technical English. This includes Markdown files, the site pages, code comments, commit messages, pull request text and GitHub comments.

- Write a maximum of 20 words in an instruction and 25 words in a description.
- Use one instruction in each sentence. Use the active voice.
- Use only the approved meaning of each word. For example, "show" always has an object: "`Img` shows the Loader", not "the Loader shows".
- Use "refer to", not "see". Use "operate", not "work", for a device or a function.

## Checks

Before you push, run the checks in `CONTRIBUTING.md`: `npx vp check`, `npm test` and `npm run build`. All of them must pass.

`vp pack` writes the `exports` map to `packages/react-image/package.json`. Commit that change. CI fails when the committed file is different.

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
