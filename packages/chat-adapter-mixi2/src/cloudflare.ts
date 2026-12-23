/**
 * mixi2 adapter for Chat SDK (Cloudflare Workers)
 *
 * Provides an adapter that runs on Cloudflare Workers.
 *
 * @module
 */

import { createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts/cloudflare'

import type { Mixi2Adapter } from './adapter'
import { createAdapter } from './factory'
import type { Mixi2WebhookAdapterConfig } from './types'

export { Mixi2Adapter } from './adapter'
export { Mixi2FormatConverter } from './format-converter'
export type {
  Mixi2RawMessage,
  Mixi2ThreadId,
  Mixi2ThreadType,
  Mixi2WebhookAdapterConfig as Mixi2AdapterConfig,
} from './types'

/** Create a mixi2 adapter for Chat SDK on Cloudflare Workers */
export const createMixi2Adapter = (config: Mixi2WebhookAdapterConfig): Mixi2Adapter => {
  return createAdapter(config, { createClient: createMixi2Client })
}
