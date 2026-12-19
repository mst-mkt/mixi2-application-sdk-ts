import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'mixi2-example-cloudflare-workers',
    compatibilityDate: '2026-12-16',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'src/index.ts',
    env: {
      SIGNATURE_PUBLIC_KEY: bindings.secret(),
    },
    observability: {
      enabled: true,
    },
  },
})
