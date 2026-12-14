import type {Meta, StoryObj} from '@storybook/react-vite'
import {type ReactElement, type ReactNode, useState} from 'react'
import {expect, waitFor} from 'storybook/test'
import {Img, type ImgProps} from '#src/index.ts'
import {
  broken,
  delayed,
  fresh,
  inRun,
  sourcesInRun,
} from '#tests/cases/serviceWorker.ts'
import {photoA, photoB} from '#tests/fixtures/photos.ts'

function Loader(): ReactNode {
  return <span className='loader'>Loading…</span>
}

function Unloader(): ReactNode {
  return <span className='unloader'>No image</span>
}

/** Renders `Img` with the run number in each URL. */
function renderInRun(
  {src, ...args}: ImgProps,
  {loaded}: {loaded: Record<string, unknown>},
): ReactElement {
  return <Img {...args} src={sourcesInRun([src].flat(), loaded.run)} />
}

const meta = {
  args: {alt: 'A photo', loader: <Loader />, unloader: <Unloader />},
  component: Img,
  render: renderInRun,
  title: 'Img',
} satisfies Meta<typeof Img>

type Story = StoryObj<typeof meta>

/** One URL. The image shows after it loads. */
const Loads: Story = {
  args: {src: fresh(photoA, 'loads')},
  play: async ({canvas}) => {
    await expect(await canvas.findByAltText('A photo')).toBeVisible()
  },
}

/** The first Source fails. The second Source shows. */
const FallsBack: Story = {
  args: {
    src: [broken(fresh(photoA, 'falls-back')), fresh(photoB, 'falls-back')],
  },
  play: async ({canvas}) => {
    const image = await canvas.findByAltText('A photo')

    await expect(image.getAttribute('src')).toContain('photo-b')
  },
}

/** No Source loads. The Unloader shows. */
const ShowsUnloader: Story = {
  args: {src: [broken(fresh(photoA, 'unloader'))]},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('No image')).toBeVisible()
  },
}

/** An empty Source list. The Unloader shows, and nothing loads. */
const EmptyList: Story = {
  args: {src: []},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('No image')).toBeVisible()
  },
}

/** A slow Source. The Loader shows, then the image. */
const ShowsLoader: Story = {
  args: {src: delayed(fresh(photoA, 'slow'), 1500)},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('Loading…')).toBeVisible()
    await expect(
      await canvas.findByAltText('A photo', {}, {timeout: 4000}),
    ).toBeVisible()
  },
}

/** A Source that never loads. The Loader stays. */
const LoadsForever: Story = {
  args: {
    // The load stops only when `Img` cancels it.
    src: async ({signal}) =>
      // oxlint-disable-next-line promise/avoid-new -- a load that never ends
      new Promise<string>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        })
      }),
  },
  play: async ({canvas}) => {
    await expect(await canvas.findByText('Loading…')).toBeVisible()
  },
}

/** A function Source loads with `fetch`, then shows a blob URL. */
const FunctionSource: Story = {
  args: {
    src: async ({signal}) => {
      const response = await fetch(photoB, {signal})
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return URL.createObjectURL(await response.blob())
    },
  },
  play: async ({canvas}) => {
    const image = await canvas.findByAltText('A photo')

    await expect(image.getAttribute('src')).toMatch(/^blob:/u)
  },
}

/** A function Source fails. The next Source, a URL, shows. */
const MixedSources: Story = {
  args: {
    src: [
      async (): Promise<string> => Promise.reject(new Error('No image')),
      fresh(photoB, 'mixed'),
    ],
  },
  play: async ({canvas}) => {
    const image = await canvas.findByAltText('A photo')

    await expect(image.getAttribute('src')).toContain('photo-b')
  },
}

/** With `decode={false}`, the image shows after it loads, with no decode. */
const NoDecode: Story = {
  args: {decode: false, src: fresh(photoA, 'no-decode')},
  play: async ({canvas}) => {
    await expect(await canvas.findByAltText('A photo')).toBeVisible()
  },
}

/** The container wraps the loaded image. */
const Container: Story = {
  args: {
    container: (children) => (
      <figure style={{margin: 0, textAlign: 'center'}}>
        {children}
        <figcaption>A caption</figcaption>
      </figure>
    ),
    src: fresh(photoA, 'container'),
  },
  play: async ({canvas}) => {
    const image = await canvas.findByAltText('A photo')

    await expect(image.closest('figure')).not.toBeNull()
    await expect(await canvas.findByText('A caption')).toBeVisible()
  },
}

/**
 * Shows a photo and a button that changes it. Each click loads a new URL, so
 * the Loader shows again after the play function has clicked.
 */
function Gallery({run, keepOld}: {run: unknown; keepOld: boolean}): ReactNode {
  const name = keepOld ? 'keep' : 'change'
  const [clicks, setClicks] = useState(0)
  const photoAt = (click: number): string =>
    click === 0
      ? inRun(fresh(photoA, name), run)
      : inRun(
          delayed(fresh(click % 2 ? photoB : photoA, `${name}-${click}`), 1500),
          run,
        )
  // The old image is the Loader. Thus, it stays during the load.
  const loader = keepOld ? (
    <img src={photoAt(Math.max(clicks - 1, 0))} alt='Old photo' />
  ) : (
    <Loader />
  )
  return (
    <div style={{display: 'grid', gap: 8, justifyItems: 'center'}}>
      <Img src={photoAt(clicks)} alt='Gallery photo' loader={loader} />
      <button type='button' onClick={() => setClicks((count) => count + 1)}>
        Next photo
      </button>
    </div>
  )
}

/** A new Source. The Loader shows, then the new image. */
const ChangesSource: Story = {
  args: {src: []},
  play: async ({canvas}) => {
    await canvas.findByAltText('Gallery photo')
    canvas.getByRole('button', {name: 'Next photo'}).click()

    await expect(await canvas.findByText('Loading…')).toBeVisible()
    await waitFor(
      async () => {
        const image = canvas.getByAltText('Gallery photo')
        await expect(image.getAttribute('src')).toContain('photo-b')
        await expect(image).toBeVisible()
      },
      {timeout: 4000},
    )
    await expect(canvas.queryByText('Loading…')).toBeNull()
  },
  render: (_args, {loaded}) => <Gallery run={loaded.run} keepOld={false} />,
}

/** A new Source, with the old image as the Loader. The old image stays until
 * the new image loads. */
const KeepOldImage: Story = {
  args: {src: []},
  play: async ({canvas}) => {
    await canvas.findByAltText('Gallery photo')
    canvas.getByRole('button', {name: 'Next photo'}).click()

    await expect(await canvas.findByAltText('Old photo')).toBeVisible()
    await waitFor(
      async () => {
        const image = canvas.getByAltText('Gallery photo')
        await expect(image.getAttribute('src')).toContain('photo-b')
        await expect(image).toBeVisible()
      },
      {timeout: 4000},
    )
    await expect(canvas.queryByAltText('Old photo')).toBeNull()
  },
  render: (_args, {loaded}) => <Gallery run={loaded.run} keepOld />,
}

/** Two `Img` elements with the same Source. The image loads one time. */
const shared = fresh(photoB, 'shared')

const SharedLoad: Story = {
  args: {src: []},
  play: async ({canvas, loaded}) => {
    const images = await canvas.findAllByAltText(/Shared photo/u)

    await expect(images).toHaveLength(2)

    const url = new URL(inRun(shared, loaded.run) as string, document.baseURI)
      .href
    await expect(performance.getEntriesByName(url)).toHaveLength(1)
  },
  render: (_args, {loaded}) => (
    <div style={{display: 'flex', gap: 8}}>
      <Img src={inRun(shared, loaded.run)} alt='Shared photo 1' />
      <Img src={inRun(shared, loaded.run)} alt='Shared photo 2' />
    </div>
  ),
}

export default meta
export {
  ChangesSource,
  Container,
  EmptyList,
  FallsBack,
  FunctionSource,
  KeepOldImage,
  Loads,
  LoadsForever,
  MixedSources,
  NoDecode,
  SharedLoad,
  ShowsLoader,
  ShowsUnloader,
}
