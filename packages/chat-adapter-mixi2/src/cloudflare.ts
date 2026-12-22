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
import type { Mixi2AdapterConfig } from './types'

export { Mixi2Adapter } from './adapter'
export { Mixi2FormatConverter } from './format-converter'
export type { Mixi2AdapterConfig, Mixi2RawMessage, Mixi2ThreadId, Mixi2ThreadType } from './types'

/** Create a mixi2 adapter for Chat SDK on Cloudflare Workers */
export const createMixi2Adapter = (config: Mixi2AdapterConfig): Mixi2Adapter => {
  return createAdapter(config, createMixi2Client)
}
