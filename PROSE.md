# Prose

The prose in this project is based on the [Google developer documentation style guide](https://developers.google.com/style), with the customizations below.

## Voice

| Text                                                      | Voice                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Docs, README, code comments, decision records, blog posts | Objective, third person, passive where natural                         |
| Commit messages and pull request titles                   | Imperative [Conventional Commits](https://www.conventionalcommits.org) |
| Pull request bodies                                       | Same as docs                                                           |
| GitHub replies                                            | Conversational, first person                                           |

## Customizations

- No contractions, except in GitHub replies.
- No em dashes.
- American spelling and sentence-case headings.
- Imperatives only for steps, such as an install command.

## Shape

Sentences follow classic style, as described in Steven Pinker's _The Sense of Style_, and the cohesion principles in Joseph Williams' _Style: Lessons in Clarity and Grace_.

- A page or section opens with its main fact.
- Related facts share a sentence.
- A paragraph holds one idea.
- Details are concrete: the option name, the default, the error, the number.
- Lists hold parallel items. Reasoning is prose.
- Names from the code are formatted as code, such as `useImage` and `srcList`.
- Pages end without a summary.

## Examples

<!-- The Before column holds the unwanted patterns on purpose, so Vale skips this table. -->
<!-- vale off -->

| Before                                                                                                                           | After                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Our powerful caching layer seamlessly handles everything for you — so you'll never have to worry about duplicate requests again! | Responses are cached by URL, so a second request for the same URL makes no network request.     |
| In this section, we'll dive into how you can configure retries.                                                                  | Retries are configured with the `retry` option, which defaults to three attempts.               |
| You don't need to call `close()`; it's not just optional, it's handled automatically.                                            | The connection is closed when the component unmounts, so a call to `close()` is not required.   |
| This release brings speed, simplicity, and reliability to your workflow.                                                         | Version 2.0 starts 40% faster, because the config file is read once instead of on each request. |

<!-- vale on -->

## Editing pass

Drafts go through the `prose-review` skill in `.agents/skills`, then the [humanizer](https://github.com/blader/humanizer) skill. Humanizer's changes toward the active voice and contractions are rejected. An agent without humanizer asks the user to install it:

```sh
npx skills add blader/humanizer --global --agent '*'
```
