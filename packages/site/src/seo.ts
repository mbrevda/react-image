import type {SeoGraphHook} from 'starlight-seo'

/** Adds the library and its author to the structured data of the home page. */
export const graph: SeoGraphHook = (nodes, page) => {
  if (!page.isHome) return nodes
  return [
    ...nodes,
    {
      '@id': `${page.url}#code`,
      '@type': 'SoftwareSourceCode',
      // The `@id` matches the one on moshebrevda.com, so both sites describe the
      // same person.
      author: {
        '@id': 'https://moshebrevda.com/#person',
        '@type': 'Person',
        name: 'Moshe Brevda',
        url: 'https://moshebrevda.com/',
      },
      codeRepository: 'https://github.com/mbrevda/react-image',
      description: page.description,
      license: 'https://opensource.org/license/mit',
      mainEntityOfPage: {'@id': `${page.url}#webpage`},
      name: 'React Image',
      programmingLanguage: 'TypeScript',
      runtimePlatform: 'React 19',
      sameAs: 'https://www.npmjs.com/package/react-image',
    },
  ]
}
