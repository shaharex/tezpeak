import { defineConfig } from 'astro/config'

export default defineConfig({
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
  vite: {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/three/build/three.core')) return 'three-core'
          },
        },
      },
    },
  },
})
