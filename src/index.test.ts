import {expect, test} from 'vite-plus/test'
import {Img, useImage} from '#src/index.ts'

test('exports Img and useImage', () => {
  expect(useImage).toBeTypeOf('function')
  expect(Img).toBeDefined()
})
