import {expect, test} from 'vite-plus/test'
import * as lib from './index.tsx'

test('exports Img and useImage', () => {
  expect(typeof lib.useImage).toBe('function')
  expect(lib.Img).toBeDefined()
})
