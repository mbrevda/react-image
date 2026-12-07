import {afterEach} from 'vite-plus/test'

// React logs this error when a component calls use() to suspend, but does
// not call use() in the render after the promise settles. The error shows
// only with some timings. Thus each test fails when React logs it.
const conditionalUse = /did not call use\(\) when it finished/u
const found: string[] = []
const consoleError = console.error.bind(console)

console.error = (...data: unknown[]): void => {
  const text = data.map(String).join(' ')
  if (conditionalUse.test(text)) found.push(text)
  consoleError(...data)
}

afterEach(() => {
  const messages = found.splice(0)
  if (messages.length > 0) throw new Error(messages.join('\n'))
})
