import {composeStories, setProjectAnnotations} from '@storybook/react-vite'
import {test} from 'vite-plus/test'
import preview from '#dev/storybook/preview.ts'
// oxlint-disable-next-line import/no-namespace -- composeStories needs the module
import * as imgStories from '#tests/cases/Img.stories.tsx'
// oxlint-disable-next-line import/no-namespace -- composeStories needs the module
import * as hookStories from '#tests/cases/useImage.stories.tsx'

// The stories use the same setup as in Storybook, such as the service worker.
const annotations = setProjectAnnotations([preview])
await annotations.beforeAll()

const {ChangesSource, ShowsLoader} = composeStories(imgStories)
const {Group, Suspends} = composeStories(hookStories)

const canvas = document.createElement('div')
document.body.append(canvas)

// A story renders again after "Rerun", or when the user opens it again. Each
// play function expects the Loader. Thus, each second run must load again.
// The play functions have the assertions.
// oxlint-disable-next-line vitest/expect-expect
test.for([
  ['Img ShowsLoader', ShowsLoader],
  ['Img ChangesSource', ChangesSource],
  ['useImage Suspends', Suspends],
  ['useImage Group', Group],
] as const)(
  '%s shows its Loader again when it renders again',
  async ([, story]) => {
    await story.run({canvasElement: canvas})
    await story.run({canvasElement: canvas})
  },
)
