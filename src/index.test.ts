import {expect, test} from 'vite-plus/test'
import {ImageLoadError, Img, useImage} from '#src/index.ts'

test('exports Img, useImage and ImageLoadError', () => {
  expect(useImage).toBeTypeOf('function')
  expect(Img).toBeDefined()
  expect(new ImageLoadError([])).toBeInstanceOf(AggregateError)
})
