import {
  composeStories,
  type composeStory,
  setProjectAnnotations,
} from '@storybook/react-vite'
import {expect, test} from 'vite-plus/test'
import {page} from 'vite-plus/test/browser'
import preview from '#dev/storybook/preview.ts'

// The stories use the same setup as in Storybook, such as the service worker.
const annotations = setProjectAnnotations([preview])
// For example, this registers the service worker. It runs one time.
await annotations.beforeAll()

// Each story file. The key is the path, and the value is the module.
const storyFiles = import.meta.glob<Parameters<typeof composeStories>[0]>(
  './**/*.stories.tsx',
  {eager: true},
)

type ComposedStory = ReturnType<typeof composeStory>

function isComposedStory(value: unknown): value is ComposedStory {
  return typeof value === 'function' && 'run' in value
}

const stories = Object.entries(storyFiles).flatMap(([path, module]) =>
  Object.entries(composeStories(module)).flatMap(([name, story]) =>
    isComposedStory(story)
      ? [
          {
            name: `${path.replace(/^\.\/|\.stories\.tsx$/gu, '').replaceAll('/', '-')}-${name}`,
            story,
          },
        ]
      : [],
  ),
)

// One canvas for all stories. Before a story renders, Storybook unmounts the
// previous story. Thus, the React root of a story is never left in a removed
// element.
const canvas = document.createElement('div')
canvas.style.display = 'inline-block'
canvas.style.padding = '8px'
document.body.append(canvas)

// The play function waits for the final state. Then the screenshot shows it.
test.for(stories)('$name looks the same', async ({name, story}) => {
  await story.run({canvasElement: canvas})

  await expect(page.elementLocator(canvas)).toMatchScreenshot(name)
})
