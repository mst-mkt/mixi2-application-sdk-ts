import type { Authenticator, Mixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { createAuthenticator } from '@mst-mkt/mixi2-application-sdk-ts'

import { Mixi2Adapter } from './adapter'
import type { Mixi2AdapterConfig } from './types'

export const createAdapter = (
  config: Mixi2AdapterConfig,
  createClient: (config: { readonly authenticator: Authenticator }) => Mixi2Client,
): Mixi2Adapter => {
  if ('client' in config) return new Mixi2Adapter(config)

  const { clientId, clientSecret, ...options } = config
  const authenticator = createAuthenticator({ clientId, clientSecret })
  const client = createClient({ authenticator })

  return new Mixi2Adapter({ ...options, client })
}
