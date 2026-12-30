import { tegami } from 'tegami'
import { jsr } from 'tegami-jsr'
import { runCli } from 'tegami/cli'
import { github } from 'tegami/plugins/github'

const paper = tegami({
  plugins: [github({ repo: 'mst-mkt/mixi2-application-sdk-ts' }), jsr()],
  groups: {
    'mixi2-application-sdk-ts': { syncBump: true, syncGitTag: true },
    'chat-adapter-mixi2': {
      syncBump: true,
      syncGitTag: true,
      syncChangelog: true,
    },
  },
  packages: {
    '@mst-mkt/mixi2-application-sdk-ts': { group: 'mixi2-application-sdk-ts' },
    'chat-adapter-mixi2': { group: 'chat-adapter-mixi2' },
    '@mst-mkt/chat-adapter-mixi2': { group: 'chat-adapter-mixi2' },
  },
  npm: {
    trustedPublish: { provider: 'github', workflow: 'release.yaml' },
  },
})

await runCli(paper)
