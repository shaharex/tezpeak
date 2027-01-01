import { defineConfig } from 'astro/config'
import node from '@astrojs/node'
import vercel from '@astrojs/vercel'

export default defineConfig({
  adapter: process.env.TEZPEAK_BUILD_TARGET === 'vercel' ? vercel() : node({ mode: 'standalone' }),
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
