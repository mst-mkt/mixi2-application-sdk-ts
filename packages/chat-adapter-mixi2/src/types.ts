import type {
  Authenticator,
  ChatMessage,
  EventHandler,
  Mixi2Client,
  OnErrorHandler,
  User,
} from '@mst-mkt/mixi2-application-sdk-ts'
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

type BaseConfig = {
  /** Kinds of conversation the adapter handles */
  readonly threadTypes: readonly [Mixi2ThreadType, ...Mixi2ThreadType[]]
  /** Bot user name (defaults to `mixi2-bot`) */
  readonly userName?: string
  /** Logger (defaults to the logger of the Chat instance) */
  readonly logger?: Logger
}

type WebhookConfig = {
  /** Receive events by webhook (default) */
  readonly mode?: 'webhook'
  /** Public key for verifying webhook signatures */
  readonly signaturePublicKey: string
}

type StreamConfig = {
  /** Receive events over the gRPC stream. Call `bot.initialize()` to start it */
  readonly mode: 'stream'
}

type ExistingClient = {
  readonly client: Mixi2Client
  /** Authenticator used by `client`, also needed to upload media */
  readonly authenticator: Authenticator
}

type Credentials = {
  readonly clientId: string
  readonly clientSecret: string
}

export type WatchStream = (
  handler: EventHandler,
  options: { readonly signal: AbortSignal; readonly onError: OnErrorHandler },
) => Promise<void>

/** Options for `Mixi2Adapter` */
export type Mixi2AdapterOptions = BaseConfig &
  ExistingClient &
  (WebhookConfig | (StreamConfig & { readonly watchStream: WatchStream }))

/** Options for `createMixi2Adapter` on Cloudflare Workers, where only webhooks are available */
export type Mixi2WebhookAdapterConfig = BaseConfig & WebhookConfig & (ExistingClient | Credentials)

/** Options for `createMixi2Adapter`, taking either a client or credentials */
export type Mixi2AdapterConfig =
  | Mixi2WebhookAdapterConfig
  | (BaseConfig & StreamConfig & Credentials)
