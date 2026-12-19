import { defineConfig } from 'vite-plus'

export default defineConfig({
  run: {
    tasks: {
      check: {
        command: 'vp check',
        dependsOn: [
          '@mst-mkt/mixi2-application-sdk-ts#build',
          'mixi2-example-cloudflare-workers#generate:types',
        ],
      },
      fix: {
        command: 'vp check --fix',
        dependsOn: [
          '@mst-mkt/mixi2-application-sdk-ts#build',
          'mixi2-example-cloudflare-workers#generate:types',
        ],
      },
      release: {
        command: 'changeset publish',
        dependsOn: ['@mst-mkt/mixi2-application-sdk-ts#build'],
        cache: false,
      },
      version: {
        command: 'changeset version && node ./scripts/sync-jsr-version.ts',
        cache: false,
      },
    },
  },
  test: {
    projects: ['packages/*'],
  },
  staged: {
    '*': 'vp check --fix',
  },
  fmt: {
    ignorePatterns: ['**/dist/**', '**/src/gen/**', '.changeset/**', '**/CHANGELOG.md'],
    semi: false,
    singleQuote: true,
    sortImports: {},
    sortPackageJson: {
      sortScripts: false,
    },
  },
  lint: {
    plugins: ['import', 'vitest'],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    ignorePatterns: ['**/dist/**', '**/src/gen/**'],
    rules: {
      'no-unused-vars': 'warn',
      'typescript/consistent-type-imports': 'warn',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
  },
})
