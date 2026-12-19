import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'mixi2-example-cloudflare-workers',
    compatibilityDate: '2026-03-09',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'src/index.ts',
    observability: {
      enabled: true,
    },
  },
})
