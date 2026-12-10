---
name: prose-review
description: Fresh-eyes review of drafted prose. Use after drafting docs, comments, commit messages, pull request text, or GitHub replies, before they are committed or posted.
---

# Prose review

A writer cannot hear a draft in the same context that produced it. This review gives the draft to a reader who never saw that context, and the reader flags each sentence that does not earn its place.

## Steps

1. Start a subagent with only the draft and the checklist below. Leave out the conversation, the goals, and the style discussion, because they let a reader fill gaps the text leaves open. Without subagents, run the checklist yourself and treat the result as a weaker review.
2. Give the subagent this prompt, followed by the checklist and the draft:

   > Read the text below as someone who knows nothing about how it was written. Check every sentence against every item in the checklist. For each sentence that fails, return the sentence, the item it fails, and a rewrite or "delete." Return nothing for sentences that pass.

3. Apply the findings you agree with. Rewrite a flagged sentence around what it needs to say instead of swapping words inside it.
4. Run the humanizer skill on the result, as `PROSE.md` describes.

The review is done when the subagent has returned and every finding is applied or rejected with a reason.

## Checklist

- **Nothing new.** The reader already knows it from the title, the heading, the filename, or an earlier sentence.
- **Restatement.** The second half of the sentence repeats the first, or the next sentence repeats this one with more force.
- **Virtue instead of fact.** The sentence praises a quality (such as "natural," "exact enough to act on," or "robust") and gives the reader nothing to check.
- **Setup colon.** A colon that announces a reveal. A colon before a list or an example is fine.
- **False link.** "And" or "so" joins two statements with no logical connection between them.
- **Orphan reference.** "The reader," "the diff," "each," or "this" points to something the draft never introduced.
- **Spelled-out default.** The sentence states a fallback every reader assumes, such as "this file wins where the two differ."
- **Order instead of description.** An imperative in text that sets a standard. Imperatives belong to steps that the reader carries out.
- **Wrong register.** A full sentence in a table cell or a heading, where a label fits.
- **Staccato.** Three or more short sentences in a row that state one idea in pieces.
- **Wrong shape.** Paragraphs where a heading and short bullets would say it in half the words, or bullets that chop up what reads better as a sentence.
- **Unspeakable.** Read aloud, it is not something a developer would say to a colleague.

## Examples

These passages failed the maintainer's review.

| Draft                                                                                                                                                                                                                    | Fails                                                                    | Fix                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| This guide sets the voice for all prose in the project. The base is the Google developer documentation style guide. Follow the Google guide for anything this file does not cover. Where the two differ, this file wins. | Nothing new, staccato, order instead of description, spelled-out default | The prose in this project is based on the Google developer documentation style guide, with the customizations below. |
| Each text is read by people and by language models, and the same writing serves both: natural sentences that are exact enough to act on.                                                                                 | Orphan reference, restatement, setup colon, virtue instead of fact       | Delete.                                                                                                              |
| Objective and in the third person. The text describes the code, and the reader is rarely addressed.                                                                                                                      | Wrong register, false link, orphan reference                             | Objective, third person, passive where natural                                                                       |
| The Google guide addresses the reader in the second person and the active voice. This project describes the code instead.                                                                                                | Nothing new                                                              | Delete.                                                                                                              |

Several checks are adapted from [`riekelt/technical-writer`](https://github.com/riekelt/technical-writer) (MIT).
