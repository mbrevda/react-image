import type {Element, Nodes, Root} from 'hast'
import {fromHtml} from 'hast-util-from-html'
import {toString} from 'hast-util-to-string'
/**
 * Checks the built site in `dist/site` after `astro build`.
 *
 * - Coverage: the Reference entries and the package exports are the same set.
 * - Cross-links: an export name in inline code on a quick start, Learn, or Guide
 *   page links to its Reference entry, and each entry links to a Learn page.
 * - Consent: every page except the playground has the consent banner, which loads
 *   the analytics. The playground is left out because its URL can hold a private
 *   image URL.
 * - URLs: each page and heading in `packages/site/urls.txt` still resolves, as
 *   a page, a redirect, or an `id`. New pages and headings are added to the
 *   file, and CI fails when the committed file is out of date.
 */
import {readFile, readdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseSync} from 'oxc-parser'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const site = path.join(root, 'dist/site')
const urlsFile = path.join(root, 'packages/site/urls.txt')
const index = path.join(root, 'packages/react-image/src/index.ts')

/**
 * Folders in the build that do not hold docs pages. The changelog pages are
 * left out because each release adds some, which would make the committed
 * `urls.txt` out of date.
 */
const ignored = new Set(['_astro', 'cases', 'changelog', 'pagefind'])

const errors: string[] = []

type Page = {url: string; tree: Root; ids: Set<string>; redirect: string | null}

/** Calls `visit` for each element, with its ancestors, outermost first. */
function walk(
  node: Nodes,
  visit: (node: Element, ancestors: Element[]) => void,
  ancestors: Element[] = [],
): void {
  if (node.type === 'element') visit(node, ancestors)
  if (!('children' in node)) return
  const next = node.type === 'element' ? [...ancestors, node] : ancestors
  for (const child of node.children) walk(child, visit, next)
}

function isElement(node: Nodes, tagName: string): node is Element {
  return node.type === 'element' && node.tagName === tagName
}

function classes(node: Element): string[] {
  const value = node.properties.className
  return Array.isArray(value) ? value.map(String) : []
}

async function readPage(file: string, url: string): Promise<Page> {
  const tree = fromHtml(await readFile(file, 'utf8'))
  const ids = new Set<string>()
  let redirect: string | null = null
  walk(tree, (node) => {
    if (typeof node.properties.id === 'string') ids.add(node.properties.id)
    const {content} = node.properties
    if (
      node.tagName === 'meta' &&
      node.properties.httpEquiv?.toString() === 'refresh' &&
      typeof content === 'string'
    ) {
      redirect = /url=(.*)$/i.exec(content)?.[1] ?? null
    }
  })
  return {ids, redirect, tree, url}
}

async function readPages(folder = site, url = '/'): Promise<Page[]> {
  const entries = await readdir(folder, {withFileTypes: true})
  const found = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory() && !ignored.has(entry.name)) {
        const nested = url === '/' ? `/${entry.name}` : `${url}/${entry.name}`
        return readPages(path.join(folder, entry.name), nested)
      }
      if (entry.name !== 'index.html') return []
      return [await readPage(path.join(folder, entry.name), url)]
    }),
  )
  return found.flat()
}

const pages = await readPages()
const byUrl = new Map(pages.map((page) => [page.url, page]))

// Coverage: each export has one Reference entry, an h2 whose id is its name.
const parsed = parseSync(index, await readFile(index, 'utf8'))
const exports = new Set(
  parsed.module.staticExports.flatMap(({entries}) =>
    entries.map(({exportName}) => exportName.name ?? ''),
  ),
)

/** The URL of each Reference entry, by export name. */
const entries = new Map<string, string>()

for (const page of pages.filter(({url}) => url.startsWith('/reference/'))) {
  walk(page.tree, (wrapper) => {
    if (!classes(wrapper).includes('level-h2')) return
    const heading = wrapper.children.find((child) => isElement(child, 'h2'))
    const id = heading?.properties.id
    if (typeof id !== 'string') return
    if (entries.has(id)) {
      errors.push(
        `${page.url}#${id}: ${id} has a second entry, at ${entries.get(id)}`,
      )
    }
    entries.set(id, `${page.url}#${id}`)
    if (!exports.has(id)) {
      errors.push(`${page.url}#${id}: no export is named ${id}`)
    }

    // The entry runs from its heading to the next h2.
    const parent = page.tree
    let found = false
    walk(parent, (section) => {
      const start = section.children.indexOf(wrapper)
      if (start === -1) return
      const rest = section.children.slice(start + 1)
      const end = rest.findIndex(
        (node) => node.type === 'element' && classes(node).includes('level-h2'),
      )
      for (const node of end === -1 ? rest : rest.slice(0, end)) {
        walk(node, (link) => {
          if (
            link.tagName === 'a' &&
            String(link.properties.href).startsWith('/learn/')
          ) {
            found = true
          }
        })
      }
    })
    if (!found) {
      errors.push(`${page.url}#${id}: the entry has no link to a Learn page`)
    }
  })
}

for (const name of exports) {
  if (!entries.has(name)) {
    errors.push(`${name}: the export has no Reference entry`)
  }
}

// Cross-links: an export name in inline code links to its entry.
const linked = ['/start/', '/learn/', '/guides/']
for (const page of pages.filter(({url}) =>
  linked.some((prefix) => url.startsWith(prefix)),
)) {
  walk(page.tree, (code, ancestors) => {
    if (
      code.tagName !== 'code' ||
      ancestors.some((node) => node.tagName === 'pre')
    ) {
      return
    }
    const name = toString(code).replace(/\(\)$/, '')
    const entry = entries.get(name)
    if (!entry) return
    const link = ancestors.findLast((node) => node.tagName === 'a')
    if (link?.properties.href !== entry) {
      errors.push(
        `${page.url}: \`${toString(code)}\` does not link to ${entry}`,
      )
    }
  })
}

// Consent: only the playground has no banner.
for (const page of pages.filter(({redirect}) => !redirect)) {
  let hasBanner = false
  walk(page.tree, (node) => {
    if (classes(node).includes('consent')) hasBanner = true
  })
  if (hasBanner === (page.url === '/playground')) {
    errors.push(
      `${page.url}: the page has ${hasBanner ? 'an unexpected' : 'no'} consent banner`,
    )
  }
}

// URLs: each listed URL resolves, and new URLs are added to the list.
function resolves(url: string, seen = new Set<string>()): boolean {
  const [pathname = '', hash] = url.split('#')
  const page = byUrl.get(pathname)
  if (!page) return false
  if (page.redirect) {
    if (seen.has(page.redirect)) return false
    seen.add(page.redirect)
    return resolves(hash ? `${page.redirect}#${hash}` : page.redirect, seen)
  }
  return hash === undefined || page.ids.has(hash)
}

const urlsText = await readFile(urlsFile, 'utf8').catch(() => '')
const listed = urlsText.split('\n').filter(Boolean)
for (const url of listed) {
  if (!resolves(url)) {
    errors.push(
      `${url}: listed in urls.txt, but the build has no such page or anchor`,
    )
  }
}

const current = new Set<string>()
for (const page of pages) {
  if (page.redirect || page.url === '/404') continue
  current.add(page.url)
  walk(page.tree, (heading, ancestors) => {
    const inContent = ancestors.some((node) =>
      classes(node).includes('sl-markdown-content'),
    )
    if (
      inContent &&
      /^h[2-6]$/.test(heading.tagName) &&
      typeof heading.properties.id === 'string'
    ) {
      current.add(`${page.url}#${heading.properties.id}`)
    }
  })
}

const all = [...new Set([...listed, ...current])].sort()
await writeFile(urlsFile, `${all.join('\n')}\n`)

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(
    `${entries.size} Reference entries, ${pages.length} pages and ${all.length} URLs check out.`,
  )
}
