import type {APIRoute} from 'astro'
import sharp from 'sharp'
import demo from '#github/demo.svg?raw'

const WIDTH = 1200
const HEIGHT = 630
const MARGIN = 40
const BACKGROUND = '#f6f8fa'

/**
 * The social image, a PNG made from the demo in its light colors, because social
 * sites do not show an SVG. Each CSS variable is replaced by its value, because
 * sharp does not read them.
 */
export const GET: APIRoute = async () => {
  const [, light = ''] = /:root \{([^}]*)\}/.exec(demo) ?? []
  const colors = new Map(
    [...light.matchAll(/(--[a-z]+): ([^;]+);/g)].map(([, name, value]) => [
      name,
      value,
    ]),
  )
  const still = demo
    .replaceAll(/var\((--[a-z]+)\)/g, (match, name: string) => {
      const color = colors.get(name)
      if (!color) throw new Error(`demo.svg has no value for ${match}`)
      return color
    })
    // The animated progress bar is hidden, because it shows as a dotted line in
    // a still image.
    .replace('</style>', '.progress { display: none; }</style>')

  const image = await sharp(Buffer.from(still), {density: 144})
    .resize(WIDTH - 2 * MARGIN, HEIGHT - 2 * MARGIN, {
      background: BACKGROUND,
      fit: 'contain',
    })
    .extend({
      background: BACKGROUND,
      bottom: MARGIN,
      left: MARGIN,
      right: MARGIN,
      top: MARGIN,
    })
    .flatten({background: BACKGROUND})
    .png()
    .toBuffer()
  return new Response(new Uint8Array(image))
}
