import {satteri} from '@astrojs/markdown-satteri'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import starlight from '@astrojs/starlight'
import {pluginCollapsibleSections} from '@expressive-code/plugin-collapsible-sections'
import type {AstroIntegration} from 'astro'
import {defineConfig} from 'astro/config'
import {execFileSync, spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import starlightChangelogs, {
  makeChangelogsSidebarLinks,
} from 'starlight-changelogs'
import starlightLinksValidator from 'starlight-links-validator'
import starlightMdTxt from 'starlight-md-txt'
import starlightSeo from 'starlight-seo'
import starlightThemeRapide from 'starlight-theme-rapide'
import exportAnchors from '#src/exportAnchors.ts'

const repo = 'https://github.com/mbrevda/react-image'
const npm = 'https://www.npmjs.com/package/react-image'
const library = fileURLToPath(new URL('../react-image', import.meta.url))
const casesPort = 6006

// Run the Storybook script with Node. This operates on Windows also, where the
// `storybook` command is a `.cmd` file that `spawn` cannot start.
const storybookPackage = createRequire(import.meta.url).resolve(
  'storybook/package.json',
)
const storybookBin = path.join(
  path.dirname(storybookPackage),
  'dist/bin/dispatcher.js',
)

const docs = fileURLToPath(new URL('src/content/docs', import.meta.url))

function git(...args: string[]): string {
  return execFileSync('git', args, {cwd: docs, encoding: 'utf8'}).trim()
}

// In a shallow clone, every file appears to change in the oldest commit that was
// fetched.
const hasHistory = git('rev-parse', '--is-shallow-repository') === 'false'

/** The date of the last commit that changed the source of a page. */
function lastModified(url: string): string | undefined {
  const {pathname} = new URL(url)
  const page = `${docs}${pathname === '/' ? '/index' : pathname}`
  const file =
    pathname === '/changelog'
      ? `${library}/CHANGELOG.md`
      : [`${page}.md`, `${page}.mdx`].find((name) => existsSync(name))
  if (!hasHistory || !file) return undefined
  return git('log', '-1', '--format=%cI', '--', file) || undefined
}

// `astro dev` also starts Storybook with the test cases. The build puts the
// test cases in /cases/. In development, /cases/ goes to Storybook.
const testCases: AstroIntegration = {
  hooks: {
    'astro:server:setup': ({server}) => {
      const config = `${library}/dev/storybook`
      const port = String(casesPort)
      const storybook = spawn(
        process.execPath,
        [
          storybookBin,
          'dev',
          '-c',
          config,
          '--port',
          port,
          '--no-open',
          '--ci',
        ],
        {stdio: 'inherit'},
      )
      storybook.on('error', (error) => {
        console.error(`Storybook did not start: ${error.message}`)
      })
      server.httpServer?.on('close', () => storybook.kill())
      server.middlewares.use('/cases', (_req, res) => {
        res.writeHead(302, {location: `http://localhost:${casesPort}/`})
        res.end()
      })
    },
  },
  name: 'test-cases',
}

export default defineConfig({
  integrations: [
    react(),
    // The version pages repeat the entries of the changelog page.
    sitemap({
      filter: (page) => !page.includes('/changelog/version/'),
      serialize: (item) => ({...item, lastmod: lastModified(item.url)}),
    }),
    testCases,
    starlight({
      components: {
        Footer: './src/components/Footer.astro',
        Hero: './src/components/Hero.astro',
      },
      customCss: ['./src/styles/links.css', './src/styles/playground.css'],
      description: 'A React component and hook that load images.',
      editLink: {baseUrl: `${repo}/edit/master/packages/site/`},
      expressiveCode: {plugins: [pluginCollapsibleSections()]},
      plugins: [
        starlightThemeRapide(),
        starlightChangelogs(),
        starlightLinksValidator({exclude: ['/cases/']}),
        // Writes each docs page as Markdown, such as /start/img.md.
        starlightMdTxt({absoluteLinks: true, alternateLink: true}),
        starlightSeo({
          audit: false,
          exclude: ['/404'],
          extend: './src/seo.ts',
          image: {
            alt: 'Img tries large.jpg, which fails, then shows small.jpg.',
            height: 630,
            src: '/og.png',
            width: 1200,
          },
          publisher: {name: 'React Image', sameAs: [repo, npm]},
        }),
      ],
      sidebar: [
        {items: ['start/img', 'start/use-image'], label: 'Quick start'},
        {items: [{autogenerate: {directory: 'learn'}}], label: 'Learn'},
        {items: [{autogenerate: {directory: 'guides'}}], label: 'Guides'},
        {
          items: [
            'reference/img',
            'reference/use-image',
            'reference/source',
            'reference/image-load-error',
          ],
          label: 'Reference',
        },
        {
          items: [
            'upgrade/from-version-4',
            {
              items: makeChangelogsSidebarLinks([
                {base: 'changelog', type: 'recent'},
              ]),
              label: 'Changelog',
            },
          ],
          label: 'Upgrade',
        },
        {
          items: [
            'playground',
            {attrs: {target: '_self'}, label: 'Test cases', link: '/cases/'},
            'report-a-bug',
          ],
          label: 'Tools',
        },
      ],
      social: [{href: repo, icon: 'github', label: 'GitHub'}],
      title: 'React Image',
    }),
  ],
  markdown: {processor: satteri({hastPlugins: [exportAnchors]})},
  outDir: '../../dist/site',
  // The service worker that delays or fails image requests.
  publicDir: `${library}/dev/public`,
  // For a branch build, CI sets `SITE_URL` to the address of that branch's Preview.
  site: process.env.SITE_URL ?? 'https://react-image.moshebrevda.com',
  trailingSlash: 'never',
  vite: {
    // The playground adds `?delay` and `?fail` to the fixture URLs. These do
    // not work on a `data:` URL.
    build: {assetsInlineLimit: 0},
    resolve: {
      alias: {
        // The site uses the version of the package and the test fixtures.
        '#github': fileURLToPath(new URL('../../.github', import.meta.url)),
        '#react-image': library,
        '#tests': `${library}/tests`,
        // The site uses the library source, not the built package.
        'react-image': `${library}/src/index.ts`,
      },
      // The library source is outside the site. Use one copy of React.
      dedupe: ['react', 'react-dom'],
    },
  },
})
