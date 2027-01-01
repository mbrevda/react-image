import {docsLoader} from '@astrojs/starlight/loaders'
import {docsSchema} from '@astrojs/starlight/schema'
import {defineCollection} from 'astro:content'
import {changelogsLoader} from 'starlight-changelogs/loader'
import {seoSchema} from 'starlight-seo/schema'

export const collections = {
  changelogs: defineCollection({
    loader: changelogsLoader([
      {
        base: 'changelog',
        changelog: '../react-image/CHANGELOG.md',
        // The page size is larger than the number of versions, so all of them
        // are on one page.
        pageSize: 100,
        // In addition to the changelog page, the plugin makes two pages for each
        // version, which repeat the same entries and would crowd the search
        // results.
        pagefind: false,
        // release-please writes headings in the Conventional Changelog format.
        provider: 'conventional-changelog',
      },
    ]),
  }),
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({extend: seoSchema()}),
  }),
}
