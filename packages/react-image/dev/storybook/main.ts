import type {StorybookConfig} from '@storybook/react-vite'

const config: StorybookConfig = {
  addons: ['@storybook/addon-vitest'],
  core: {disableTelemetry: true},
  framework: '@storybook/react-vite',
  // `sw.js` delays or fails requests. Refer to dev/public/sw.js.
  staticDirs: ['../public'],
  stories: ['../../tests/cases/**/*.stories.tsx'],
  // The stories add `?delay` and `?fail` to the fixture URLs. These do not
  // work on a `data:` URL. Thus, the build does not put small files inline.
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    build: {...viteConfig.build, assetsInlineLimit: 0},
  }),
}

export default config
