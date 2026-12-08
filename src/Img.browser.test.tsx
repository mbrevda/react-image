import {expect, test} from 'vite-plus/test'
import {render} from 'vitest-browser-react'
import {Img} from '#src/index.ts'
import red from '#src/test-fixtures/red.ts'

test('img shows the image after it loads', async () => {
  const screen = await render(
    <Img src={red} alt='red square' loader={<span>loading</span>} />,
  )
  const image = screen.getByAltText('red square')

  await expect.element(image).toBeVisible()
  // A broken image can also show its alt text. Its width is 0.
  await expect.element(image).toHaveProperty('naturalWidth', 10)
})

test('img shows the Unloader when no Source loads', async () => {
  const screen = await render(
    <Img
      src={['/does-not-exist.png']}
      alt='missing'
      unloader={<span>failed</span>}
    />,
  )

  await expect.element(screen.getByText('failed')).toBeVisible()
})
