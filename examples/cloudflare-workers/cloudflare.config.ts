import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'mixi2-example-cloudflare-workers',
    compatibilityDate: '2026-12-16',
    entrypoint: 'src/index.ts',
    env: {
      CLIENT_ID: bindings.secret(),
      CLIENT_SECRET: bindings.secret(),
      SIGNATURE_PUBLIC_KEY: bindings.secret(),
    },
    observability: {
      enabled: true,
    },
  },
})
