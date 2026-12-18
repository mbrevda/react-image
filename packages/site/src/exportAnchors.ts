import type {SatteriProcessorOptions} from '@astrojs/markdown-satteri'

type HastPlugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number]

/**
 * Gives each h2 that holds only inline code, such as `## \`ImgProps\``, the
 * code text as its `id`. A Reference entry then has the export name as its
 * anchor, such as `/reference/img/#ImgProps`. Astro keeps an existing `id`.
 */
const exportAnchors: HastPlugin = {
  element: {
    filter: ['h2'],
    visit(node, ctx) {
      const [only, ...rest] = node.children
      if (!only || rest.length > 0) return
      if (only.type !== 'element' || only.tagName !== 'code') return
      ctx.setProperty(node, 'id', ctx.textContent(only))
    },
  },
  name: 'export-anchors',
}

export default exportAnchors
