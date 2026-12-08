import type {Preview} from '@storybook/react-vite'
import {newRun, registerServiceWorker} from '#tests/cases/serviceWorker.ts'

const preview: Preview = {
  // The stories use the service worker to delay or fail images.
  beforeAll: registerServiceWorker,
  // Each render of a story gets a new run number (`loaded.run`). The stories
  // add it to their URLs. Thus, a story that renders again loads again.
  loaders: [newRun],
  parameters: {layout: 'centered'},
}

export default preview
