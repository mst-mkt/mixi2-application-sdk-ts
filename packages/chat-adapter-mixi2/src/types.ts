import type { ChatMessage, Mixi2Client, User } from '@mst-mkt/mixi2-application-sdk-ts'
import type { Logger } from 'chat'

/** Kind of mixi2 conversation, which is also the type segment of a thread ID */
export type Mixi2ThreadType = 'message' // | 'post' | 'community'

/** Decoded thread ID of a mixi2 message room */
export type Mixi2ThreadId = {
  readonly type: Mixi2ThreadType
  readonly roomId: string
}

/** Raw mixi2 payload carried by Chat SDK messages */
export type Mixi2RawMessage = {
  readonly message: ChatMessage
  /** Sender of the message. Only present for received messages */
  readonly issuer?: User | undefined
}

/** Options for the mixi2 adapter */
export type Mixi2AdapterConfig = {
  readonly client: Mixi2Client
  /** Public key for verifying webhook signatures */
  readonly signaturePublicKey: string
  /** Kinds of conversation the adapter handles */
  readonly threadTypes: readonly [Mixi2ThreadType, ...Mixi2ThreadType[]]
  /** Bot user name (defaults to `mixi2-bot`) */
  readonly userName?: string
  /** Logger (defaults to the logger of the Chat instance) */
  readonly logger?: Logger
}
