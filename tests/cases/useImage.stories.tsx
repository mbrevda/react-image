import type {Meta, StoryObj} from '@storybook/react-vite'
import {type ReactElement, type ReactNode, Suspense} from 'react'
import {expect} from 'storybook/test'
import {type Source, useImage} from '#src/index.ts'
import {
  broken,
  delayed,
  fresh,
  inRun,
  sourcesInRun,
} from '#tests/cases/serviceWorker.ts'
import {ErrorBoundary} from '#tests/fixtures/ErrorBoundary.tsx'
import photoA from '#tests/fixtures/photo-a.svg?no-inline'
import photoB from '#tests/fixtures/photo-b.svg?no-inline'

function HookImage({
  srcList,
  alt = 'Hook photo',
}: {
  srcList: Source[]
  alt?: string
}): ReactNode {
  const {src} = useImage({srcList})
  return <img src={src} alt={alt} />
}

type HookProps = {srcList: Source[]}

/** Shows the hook in a Suspense boundary and an error boundary. */
function HookCase({srcList}: HookProps): ReactNode {
  return (
    <ErrorBoundary onError={<span>The error boundary caught a failure</span>}>
      <Suspense fallback={<span>Loading…</span>}>
        <HookImage srcList={srcList} />
      </Suspense>
    </ErrorBoundary>
  )
}

/** Renders the case with the run number in each URL. */
function renderInRun(
  {srcList}: HookProps,
  {loaded}: {loaded: Record<string, unknown>},
): ReactElement {
  return <HookCase srcList={sourcesInRun(srcList, loaded.run)} />
}

const meta = {
  component: HookCase,
  render: renderInRun,
  title: 'useImage',
} satisfies Meta<typeof HookCase>

type Story = StoryObj<typeof meta>

/** The hook suspends. The nearest Suspense boundary shows its fallback. */
const Suspends: Story = {
  args: {srcList: [delayed(fresh(photoA, 'hook-slow'), 1500)]},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('Loading…')).toBeVisible()
    await expect(
      await canvas.findByAltText('Hook photo', {}, {timeout: 4000}),
    ).toBeVisible()
  },
}

/** The first Source fails. The hook gives the second Source. */
const FallsBack: Story = {
  args: {
    srcList: [
      broken(fresh(photoA, 'hook-falls-back')),
      fresh(photoB, 'hook-falls-back'),
    ],
  },
  play: async ({canvas}) => {
    const image = await canvas.findByAltText('Hook photo')

    await expect(image.getAttribute('src')).toContain('photo-b')
  },
}

/** No Source loads. The hook throws to the nearest error boundary. */
const ThrowsOnFailure: Story = {
  args: {srcList: [broken(fresh(photoA, 'hook-broken'))]},
  play: async ({canvas}) => {
    await expect(
      await canvas.findByText('The error boundary caught a failure'),
    ).toBeVisible()
  },
}

/** Two hooks in one Suspense boundary. The two images show together, after
 * the slower image loads. */
const Group: Story = {
  args: {srcList: []},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('Loading…')).toBeVisible()
    const images = await canvas.findAllByAltText(
      /Group photo/u,
      {},
      {timeout: 4000},
    )

    await expect(images).toHaveLength(2)
  },
  render: (_args, {loaded}) => (
    <Suspense fallback={<span>Loading…</span>}>
      <div style={{display: 'grid', gap: 8}}>
        <HookImage
          srcList={[inRun(fresh(photoA, 'group'), loaded.run)]}
          alt='Group photo 1'
        />
        <HookImage
          srcList={[inRun(delayed(fresh(photoB, 'group'), 1500), loaded.run)]}
          alt='Group photo 2'
        />
      </div>
    </Suspense>
  ),
}

export default meta
export {FallsBack, Group, Suspends, ThrowsOnFailure}
