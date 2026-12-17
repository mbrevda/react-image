/**
 * Type-checks every code example in the docs against the library source.
 *
 * Each fenced block in the site pages, `README.md`, and `UPGRADE.md` is written
 * to `packages/site/.examples/` as its own module, and `tsc` checks them all.
 * A block in `sh`, `text`, or `diff` is not code and is skipped. A block with no
 * language, or with any other language, fails the check.
 */
import {spawnSync} from 'node:child_process'
import {glob, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const out = path.join(root, 'packages/site/.examples')

const checked = new Set(['js', 'jsx', 'ts', 'tsx'])
const skipped = new Set(['diff', 'sh', 'text'])

const sources = [
  'README.md',
  'packages/react-image/UPGRADE.md',
  ...(await Array.fromAsync(
    glob('packages/site/src/content/docs/**/*.{md,mdx}', {cwd: root}),
  )),
].sort()

type Block = {file: string; line: number; lang: string; code: string}

/** Reads the fenced blocks of a Markdown file, including the indented blocks in a list. */
function readBlocks(file: string, text: string): Block[] {
  const blocks: Block[] = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^(\s*)(`{3,})(.*)$/.exec(lines[i] ?? '')
    if (!open) continue
    const [, indent = '', fence = '', info = ''] = open
    const body: string[] = []
    let end = i + 1
    while (
      end < lines.length &&
      !(lines[end] ?? '').startsWith(`${indent}${fence}`)
    ) {
      body.push((lines[end] ?? '').slice(indent.length))
      end += 1
    }
    blocks.push({
      code: body.join('\n'),
      file,
      lang: info.trim().split(/\s+/)[0] ?? '',
      line: i + 1,
    })
    i = end
  }
  return blocks
}

const errors: string[] = []
const modules: {name: string; block: Block}[] = []

const texts = await Promise.all(
  sources.map((file) => readFile(path.join(root, file), 'utf8')),
)

for (const [index, file] of sources.entries()) {
  for (const block of readBlocks(file, texts[index] ?? '')) {
    if (skipped.has(block.lang)) continue
    if (!checked.has(block.lang)) {
      const lang = block.lang || 'no language'
      errors.push(
        `${file}:${block.line}: a code block in ${lang} cannot be checked`,
      )
      continue
    }
    const name = `${file.replaceAll(/[/.]/g, '_')}_${block.line}.${block.lang}`
    modules.push({block, name})
  }
}

await rm(out, {force: true, recursive: true})
await mkdir(out, {recursive: true})

const tsconfig = {
  compilerOptions: {
    allowImportingTsExtensions: true,
    allowJs: true,
    checkJs: true,
    jsx: 'react-jsx',
    lib: ['es2023', 'dom', 'dom.iterable'],
    module: 'preserve',
    moduleResolution: 'bundler',
    noEmit: true,
    paths: {'react-image': ['../../react-image/src/index.ts']},
    skipLibCheck: true,
    strict: true,
    target: 'es2022',
    types: [],
  },
  files: modules.map(({name}) => name),
}
await writeFile(
  path.join(out, 'tsconfig.json'),
  JSON.stringify(tsconfig, null, 2),
)

// `export {}` makes each block a module, so names in two blocks do not clash.
await Promise.all(
  modules.map(({name, block}) =>
    writeFile(path.join(out, name), `${block.code}\nexport {}\n`),
  ),
)

const tsc = spawnSync('npx', ['tsc', '-p', out, '--pretty', 'false'], {
  cwd: root,
  encoding: 'utf8',
})

if (tsc.error) errors.push(tsc.error.message)

// Each error is mapped back to its line in the Markdown file.
for (const line of `${tsc.stdout ?? ''}\n${tsc.stderr ?? ''}`.split('\n')) {
  const match = /^(.+?)\((\d+),(\d+)\): (.*)$/.exec(line)
  const found = match && modules.find(({name}) => match[1]?.endsWith(name))
  if (!match || !found) {
    if (line.trim()) errors.push(line)
    continue
  }
  const docLine = found.block.line + Number(match[2])
  errors.push(`${found.block.file}:${docLine}: ${match[4]}`)
}
if (tsc.status !== 0 && errors.length === 0) {
  errors.push(`tsc exited with status ${String(tsc.status)}`)
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(
    `${modules.length} examples in ${sources.length} files type-check.`,
  )
}
