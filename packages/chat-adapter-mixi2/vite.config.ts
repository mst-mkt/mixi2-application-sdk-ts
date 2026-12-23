import { defineConfig } from 'vite-plus'

export default defineConfig({
  run: {
    tasks: {
      build: {
        command: 'vp pack',
        dependsOn: [{ task: 'build', from: 'dependencies' }],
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
