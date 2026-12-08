import assert from 'node:assert/strict'
import {test} from 'node:test'
import {ImageLoadError, Img, useImage} from '#src/index.ts'

test('exports Img, useImage and ImageLoadError', () => {
  assert.equal(typeof useImage, 'function')
  assert.notEqual(Img, undefined)
  assert.ok(new ImageLoadError([]) instanceof AggregateError)
})
