import { defineConfig } from 'vite-plus'

export default defineConfig({
  run: {
    tasks: {
      generate: {
        command: 'buf generate',
        cache: {
          input: [{ auto: true }, '!src/gen/**'],
          output: ['src/gen/**'],
        },
      },
      build: {
        command: 'vp pack',
      },
      dev: {
        command: 'vp pack --watch',
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
  pack: {
    entry: ['./src/index.ts', './src/cloudflare.ts'],
    format: ['esm'],
    dts: true,
    clean: true,
    platform: 'neutral',
    sourcemap: true,
    unbundle: true,
  },
})
