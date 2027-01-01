import type {APIRoute} from 'astro'
import {type CollectionEntry, getCollection} from 'astro:content'

/** The folders of the docs pages, in the order of the sidebar. */
const sections = [
  ['start', 'Quick start'],
  ['learn', 'Learn'],
  ['guides', 'Guides'],
  ['reference', 'Reference'],
  ['upgrade', 'Upgrade'],
] as const

const intro = `# React Image

> An image component and hook for React 19 that try a list of URLs in order, with a loading state and a replacement when no URL loads. The npm package is \`react-image\`.

It suits an image that can fail or load slowly and needs a fallback URL, a loading state, a signed URL, or an authorization header. It also suits a set of images that appears together. A plain \`<img>\` element is enough for an image with one reliable URL and no loading state.

Version 5 needs React 19 or later and is available only as an ES module. Its API differs from version 4, and the upgrade page below covers the changes.`

function order({data, id}: CollectionEntry<'docs'>): string {
  const position = data.sidebar.order ?? Number.MAX_SAFE_INTEGER
  return `${String(position).padStart(16, '0')} ${id}`
}

/** An index of the docs pages for agents, with a link to each as Markdown. */
export const GET: APIRoute = async ({site}) => {
  const docs = await getCollection('docs')
  docs.sort((a, b) => order(a).localeCompare(order(b), 'en'))

  const link = (title: string, path: string, description = ''): string =>
    `- [${title}](${new URL(path, site).href}): ${description}`

  const lists = sections.map(([folder, label]) => {
    const pages = docs
      .filter(({id}) => id.startsWith(`${folder}/`))
      .map(({data, id}) => link(data.title, `/${id}.md`, data.description))
    if (folder === 'upgrade') {
      pages.push(
        link('Changelog', '/changelog.md', 'The changes in each version.'),
      )
    }
    return [`## ${label}`, pages.join('\n')].join('\n\n')
  })
  return new Response(`${[intro, ...lists].join('\n\n')}\n`)
}
