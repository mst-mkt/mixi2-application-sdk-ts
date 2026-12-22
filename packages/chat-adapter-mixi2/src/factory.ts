import type {
  Authenticator,
  createStreamWatcher,
  Mixi2Client,
} from '@mst-mkt/mixi2-application-sdk-ts'
import { createAuthenticator } from '@mst-mkt/mixi2-application-sdk-ts'

import { Mixi2Adapter } from './adapter'
import type { Mixi2AdapterConfig, WatchStream } from './types'

export const createAdapter = (
  config: Mixi2AdapterConfig,
  runtime: {
    readonly createClient: (config: { readonly authenticator: Authenticator }) => Mixi2Client
    readonly createStreamWatcher?: typeof createStreamWatcher
  },
): Mixi2Adapter => {
  if (config.mode === 'stream') {
    const createWatcher = runtime.createStreamWatcher
    if (createWatcher === undefined) {
      throw new Error('mixi2 stream mode is only available on Node.js. Use webhook mode instead')
    }

    const { clientId, clientSecret, ...options } = config
    const authenticator = createAuthenticator({ clientId, clientSecret })
    const watchStream: WatchStream = async (handler, { signal, onError }) => {
      await createWatcher({ authenticator, onError }, handler).watch(signal)
    }

    return new Mixi2Adapter({
      ...options,
      client: runtime.createClient({ authenticator }),
      authenticator,
      watchStream,
    })
  }

  if ('client' in config) return new Mixi2Adapter(config)

  const { clientId, clientSecret, ...options } = config
  const authenticator = createAuthenticator({ clientId, clientSecret })

  return new Mixi2Adapter({
    ...options,
    client: runtime.createClient({ authenticator }),
    authenticator,
  })
}
