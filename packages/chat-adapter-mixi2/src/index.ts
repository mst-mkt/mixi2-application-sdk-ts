/**
 * mixi2 adapter for Chat SDK
 *
 * Provides an adapter for using mixi2 from Chat SDK.
 *
 * @module
 */

import { Mixi2Adapter } from './adapter'
import type { Mixi2AdapterConfig } from './types'

export { Mixi2Adapter } from './adapter'
export { Mixi2FormatConverter } from './format-converter'
export type { Mixi2AdapterConfig, Mixi2RawMessage, Mixi2ThreadId, Mixi2ThreadType } from './types'

/** Create a mixi2 adapter for Chat SDK */
export const createMixi2Adapter = (config: Mixi2AdapterConfig): Mixi2Adapter => {
  return new Mixi2Adapter(config)
}
