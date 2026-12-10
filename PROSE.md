# Prose

The prose in this project is based on the [Google developer documentation style guide](https://developers.google.com/style), with the customizations below. Each text is read by people and by language models, and the same writing serves both: natural sentences that are exact enough to act on.

## Approach

The stance is classic style, as described by Thomas and Turner in _Clear and Simple as the Truth_ and by Steven Pinker in _The Sense of Style_. The writer shows the reader something true, as one equal to another, without announcing, hedging, or giving orders.

Sentences follow the cohesion and concision principles of Joseph Williams in _Style: Lessons in Clarity and Grace_. Each sentence opens with what the reader already knows and ends with what is new. No word repeats an earlier point or states what the reader can infer.

## Voice by kind of text

| Kind of text                                                               | Voice                                                                                                                                    |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Documentation, the README, code comments, decision records, and blog posts | Objective and in the third person. The text describes the code, and the reader is rarely addressed.                                      |
| Commit messages and pull request titles                                    | [Conventional Commits](https://www.conventionalcommits.org), with an imperative subject such as `fix: cancel a pending load on unmount`. |
| Pull request bodies                                                        | Objective, like the documentation.                                                                                                       |
| Replies to people on GitHub                                                | Conversational and in the first person, with contractions and thanks where they fit.                                                     |

## Customizations

The Google guide addresses the reader in the second person and the active voice. This project describes the code instead.

- The subject of a sentence is the component, the option, the result, or the action, rather than the reader or the author.
- The passive voice is used where it reads naturally ("Each source is loaded in order."), and the active voice where the actor matters ("The browser caches the response.").
- Contractions are written out in full, as in "is not" and "does not."
- Clauses are separated by a period, a comma, a colon, or parentheses rather than an em dash.
- Spelling is American, and headings use sentence case.
- Imperatives are kept for steps that the reader carries out, such as an install command or the checklist in `AGENTS.md`. A standard is described rather than ordered.

## Shape

- The fact the reader came for comes first, and background follows only when it is needed.
- Related facts share a sentence, and each paragraph holds one idea.
- Details are concrete: the option name, the default value, the error, or the number.
- Lists hold parallel items, and reasoning is written as prose.
- Names from the code are formatted as code: `useImage`, `srcList`.
- A page ends when its content ends, without a closing summary.

## Examples

<!-- The Before column holds the unwanted patterns on purpose, so Vale skips this table. -->
<!-- vale off -->

| Before                                                                                                                                                                                                                   | After                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| This guide sets the voice for all prose in the project. The base is the Google developer documentation style guide. Follow the Google guide for anything this file does not cover. Where the two differ, this file wins. | The prose in this project is based on the Google developer documentation style guide, with the customizations below. |
| Our powerful caching layer seamlessly handles everything for you — so you'll never have to worry about duplicate requests again!                                                                                         | Responses are cached by URL, so a second request for the same URL is served from the cache.                          |
| In this section, we'll dive into how you can configure retries.                                                                                                                                                          | Retries are configured with the `retry` option, which defaults to three attempts.                                    |
| You don't need to call `close()`; it's not just optional, it's handled automatically.                                                                                                                                    | The connection is closed when the component unmounts, so a call to `close()` is not required.                        |
| This release brings speed, simplicity, and reliability to your workflow.                                                                                                                                                 | Version 2.0 starts 40% faster, because the config file is read once instead of on each request.                      |

<!-- vale on -->

## Editing pass

A draft gets two passes. The first is a cut pass: a sentence stays only if removing it loses something the reader could not infer from the title, the heading, or the sentence before it.

The second pass is the [humanizer](https://github.com/blader/humanizer) skill, which removes the patterns of AI-written text. Humanizer prefers the active voice and contractions, so those two changes are rejected. An agent without humanizer asks the user to install it:

```sh
npx skills add blader/humanizer --global --agent '*'
```
