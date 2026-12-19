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
      test: {
        command: 'vp test run',
      },
      'test:watch': {
        command: 'vp test',
      },
      'test:ci': {
        command: 'vp test run --reporter=default --reporter=github-actions',
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
  pack: {
    entry: ['./src/index.ts'],
    format: ['esm'],
    dts: true,
    clean: true,
    platform: 'neutral',
    sourcemap: true,
    unbundle: true,
  },
})
