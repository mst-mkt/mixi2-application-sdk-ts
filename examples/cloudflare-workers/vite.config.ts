import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [cloudflare()],
  run: {
    tasks: {
      'generate:types': {
        command: 'cf workers types',
      },
      deploy: {
        command: 'cf deploy',
        dependsOn: [{ task: 'build', from: 'dependencies' }],
        cache: false,
      },
    },
  },
})
