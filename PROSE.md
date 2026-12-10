# Prose

This guide sets the voice for all prose in the project. The base is the [Google developer documentation style guide](https://developers.google.com/style). Follow the Google guide for anything this file does not cover. Where the two differ, this file wins.

The project's `AGENTS.md` names the reader and the project terms.

## Voice by kind of text

| Kind of text                                                               | Voice                                                                                                                             |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Documentation, the README, code comments, decision records, and blog posts | Objective. Refer to the reader in the third person, or not at all.                                                                |
| Commit messages and pull request titles                                    | [Conventional Commits](https://www.conventionalcommits.org), with an imperative subject: `fix: cancel a pending load on unmount`. |
| Pull request bodies                                                        | Objective, as for documentation.                                                                                                  |
| Replies to people on GitHub                                                | Conversational. First person, contractions, and thanks are welcome.                                                               |

## Objective voice

Write about the code. The subject of a sentence is the component, the option, the result, or the action. The reader and the author are not the subject.

- Use the passive voice where it reads naturally: "Each source is loaded in order." Use the active voice when the actor matters: "The browser caches the response."
- Write out every contraction, for example "is not," "does not," and "it is."
- Separate clauses with a period, a comma, a colon, or parentheses. The em dash is not used.
- State facts plainly. Each claim is specific enough to check against the code.
- Use American English and sentence case for headings.

## Shape

- Lead with the fact the reader came for. Background follows, if it is needed.
- Keep one idea in each paragraph.
- Give the concrete detail: the option name, the default value, the error, or the number.
- Use a list only for items that are parallel. Use prose for reasoning.
- Format names from the code as code: `useImage`, `srcList`.
- End a page when its content ends. The last paragraph carries information, like every other paragraph.

## Examples

<!-- The "Before" lines show the patterns on purpose. -->
<!-- vale off -->

| Before                                                                                                                           | After                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Our powerful caching layer seamlessly handles everything for you — so you'll never have to worry about duplicate requests again! | Responses are cached by URL. A second request for the same URL is served from the cache.        |
| In this section, we'll dive into how you can configure retries.                                                                  | Retries are configured with the `retry` option. The default is three attempts.                  |
| You don't need to call `close()`; it's not just optional, it's handled automatically.                                            | The connection is closed when the component unmounts. A call to `close()` is not required.      |
| This release brings speed, simplicity, and reliability to your workflow.                                                         | Version 2.0 starts 40% faster, because the config file is read once instead of on each request. |

<!-- vale on -->

## Editing pass

After a draft is written, run the [humanizer](https://github.com/blader/humanizer) skill on it to remove the patterns of AI-written text. Where humanizer and this file differ, this file wins. For example, keep the passive voice and the full forms of contractions.

If humanizer is not installed, ask the user to install it:

```sh
npx skills add blader/humanizer --global --agent '*'
```
