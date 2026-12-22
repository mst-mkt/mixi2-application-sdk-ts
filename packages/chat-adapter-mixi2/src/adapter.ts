import type {
  Authenticator,
  EventHandler,
  Mixi2Client,
  OnErrorHandler,
} from '@mst-mkt/mixi2-application-sdk-ts'
import { createEventHandler, createWebhookHandler } from '@mst-mkt/mixi2-application-sdk-ts'
import type { Adapter, ChatInstance, Logger, RawMessage, WebhookOptions } from 'chat'
import { ChatError, ConsoleLogger, Message, NotImplementedError } from 'chat'

import { Mixi2FormatConverter } from './format-converter'
import { uploadMedia } from './media'
import type { Mixi2AdapterOptions, Mixi2RawMessage, Mixi2ThreadId, WatchStream } from './types'
import {
  countCodePoints,
  getAttachments,
  getFiles,
  mediaToAttachments,
  streamChunkToText,
  timestampToDate,
} from './utils'

const ADAPTER_NAME = 'mixi2'
const MAX_MESSAGE_LENGTH = 1000

type Base = Adapter<Mixi2ThreadId, Mixi2RawMessage>

/** Chat SDK adapter for mixi2 */
export class Mixi2Adapter implements Base {
  readonly name: string = ADAPTER_NAME
  readonly userName: string
  readonly persistThreadHistory: boolean = true

  private readonly client: Mixi2Client
  private readonly authenticator: Authenticator
  private readonly receiver:
    | { readonly mode: 'webhook'; readonly signaturePublicKey: string }
    | { readonly mode: 'stream'; readonly watchStream: WatchStream }
  private readonly converter = new Mixi2FormatConverter()
  private readonly customLogger: Logger | undefined
  private logger: Logger
  private chat: ChatInstance | null = null
  private eventStream: {
    readonly controller: AbortController
    readonly watching: Promise<void>
  } | null = null

  constructor(config: Mixi2AdapterOptions) {
    this.client = config.client
    this.authenticator = config.authenticator
    this.receiver =
      config.mode === 'stream'
        ? { mode: 'stream', watchStream: config.watchStream }
        : { mode: 'webhook', signaturePublicKey: config.signaturePublicKey }
    this.userName = config.userName ?? 'mixi2-bot'
    this.customLogger = config.logger
    this.logger = config.logger ?? new ConsoleLogger('info', ADAPTER_NAME)
  }

  readonly initialize: Base['initialize'] = async (chat) => {
    this.chat = chat
    this.logger = this.customLogger ?? chat.getLogger(ADAPTER_NAME)

    if (this.receiver.mode === 'stream' && this.eventStream === null) {
      const controller = new AbortController()
      const watching = this.receiver
        .watchStream(this.createChatEventHandler(chat), {
          signal: controller.signal,
          onError: this.logEventError,
        })
        .catch((error: unknown) => this.logger.error('mixi2 event stream stopped', error))
      this.eventStream = { controller, watching }
    }
  }

  readonly disconnect: NonNullable<Base['disconnect']> = async () => {
    this.eventStream?.controller.abort()
    await this.eventStream?.watching
    this.eventStream = null
  }

  readonly encodeThreadId: Base['encodeThreadId'] = ({ type, roomId }) => {
    return `${ADAPTER_NAME}:${type}:${roomId}`
  }

  readonly decodeThreadId: Base['decodeThreadId'] = (threadId) => {
    const [adapter, type, roomId, ...rest] = threadId.split(':')
    if (adapter !== ADAPTER_NAME || type !== 'message' || !roomId || rest.length > 0) {
      throw new Error(`Invalid mixi2 thread ID: ${threadId}`)
    }

    return { type, roomId }
  }

  readonly channelIdFromThreadId: Base['channelIdFromThreadId'] = (threadId) => threadId

  readonly isDM: NonNullable<Base['isDM']> = () => true

  readonly getChannelVisibility: NonNullable<Base['getChannelVisibility']> = () => 'private'

  readonly handleWebhook: Base['handleWebhook'] = async (request, options) => {
    const chat = this.chat
    if (chat === null) {
      throw new Error('mixi2 adapter is not initialized')
    }
    if (this.receiver.mode !== 'webhook') {
      throw new Error('mixi2 adapter receives events over the stream, not by webhook')
    }

    const webhookHandler = createWebhookHandler(
      {
        signaturePublicKey: this.receiver.signaturePublicKey,
        syncHandling: true,
        onError: this.logEventError,
      },
      this.createChatEventHandler(chat, options),
    )

    return webhookHandler(request)
  }

  readonly parseMessage: Base['parseMessage'] = (raw) => {
    const { message, issuer } = raw
    const { text, formatted } = this.converter.parseIncoming(message.text)

    return new Message({
      id: message.messageId,
      threadId: this.encodeThreadId({ type: 'message', roomId: message.roomId }),
      text,
      formatted,
      raw,
      author: {
        userId: message.creatorId,
        userName: issuer?.name ?? message.creatorId,
        fullName: issuer?.displayName ?? '',
        isBot: false,
        isMe: false,
      },
      metadata: {
        dateSent: timestampToDate(message.createdAt),
        edited: false,
      },
      attachments: message.mediaList.flatMap(mediaToAttachments),
    })
  }

  readonly postMessage: Base['postMessage'] = async (threadId, message) => {
    const { roomId } = this.decodeThreadId(threadId)
    if (getAttachments(message).length > 0) {
      throw new NotImplementedError(
        'mixi2 adapter does not support attachments, use files',
        'attachments',
      )
    }
    const files = getFiles(message)
    if (files.length > 1) {
      throw new ChatError('mixi2 can send only one file per message', 'VALIDATION_ERROR')
    }

    const file = files.at(0)
    const text = this.converter.renderPostable(message)
    const hasText = text.trim() !== ''
    if (file === undefined && !hasText) {
      throw new ChatError('mixi2 cannot send a message with empty text', 'VALIDATION_ERROR')
    }
    if (countCodePoints(text) > MAX_MESSAGE_LENGTH) {
      throw new ChatError(
        `mixi2 cannot send a message longer than ${MAX_MESSAGE_LENGTH} characters`,
        'VALIDATION_ERROR',
      )
    }

    if (file === undefined) {
      return this.sendChatMessage(threadId, { roomId, text })
    }

    const mediaId = await uploadMedia(this.client, this.authenticator, file)
    if (hasText) {
      await this.sendChatMessage(threadId, { roomId, text })
    }

    return this.sendChatMessage(threadId, { roomId, mediaId })
  }

  readonly stream: NonNullable<Base['stream']> = async (threadId, textStream) => {
    const chunks = await Array.fromAsync(textStream)
    const markdown = chunks.map(streamChunkToText).join('')

    return this.postMessage(threadId, { markdown })
  }

  readonly editMessage: Base['editMessage'] = async () => {
    throw new NotImplementedError('mixi2 does not support editing messages', 'editMessage')
  }

  readonly deleteMessage: Base['deleteMessage'] = async () => {
    throw new NotImplementedError('mixi2 does not support deleting messages', 'deleteMessage')
  }

  readonly addReaction: Base['addReaction'] = async () => {
    throw new NotImplementedError('mixi2 does not support reactions on messages', 'addReaction')
  }

  readonly removeReaction: Base['removeReaction'] = async () => {
    throw new NotImplementedError('mixi2 does not support removing reactions', 'removeReaction')
  }

  readonly fetchMessages: Base['fetchMessages'] = async () => ({
    messages: [],
  })

  readonly fetchThread: Base['fetchThread'] = async (threadId) => ({
    id: threadId,
    channelId: this.channelIdFromThreadId(threadId),
    channelVisibility: this.getChannelVisibility(threadId),
    isDM: this.isDM(threadId),
    metadata: {},
  })

  readonly getUser: NonNullable<Base['getUser']> = async (userId) => {
    const { users } = await this.client.getUsers({ userIdList: [userId] })
    const user = users.at(0)
    if (user === undefined) return null

    return {
      userId: user.userId,
      userName: user.name,
      fullName: user.displayName,
      isBot: false,
      ...(user.userAvatar === undefined ? {} : { avatarUrl: user.userAvatar.largeImageUrl }),
    }
  }

  readonly startTyping: Base['startTyping'] = async () => {}

  readonly renderFormatted: Base['renderFormatted'] = (content) => {
    return this.converter.fromAst(content)
  }

  private readonly createChatEventHandler = (
    chat: ChatInstance,
    options?: WebhookOptions,
  ): EventHandler => {
    return createEventHandler({
      chatMessageReceived: ({ message, issuer }) => {
        if (message === undefined) return

        const parsed = this.parseMessage({ message, issuer })
        chat.processMessage(this, parsed.threadId, parsed, options).catch(() => undefined)
      },
    })
  }

  private readonly logEventError: OnErrorHandler = (error) => {
    this.logger.error('mixi2 event handling failed', error)
  }

  private readonly sendChatMessage = async (
    threadId: string,
    request: Parameters<Mixi2Client['sendChatMessage']>[0],
  ): Promise<RawMessage<Mixi2RawMessage>> => {
    const { message } = await this.client.sendChatMessage(request)
    if (message === undefined) {
      throw new Error('mixi2 API returned no message for SendChatMessage')
    }

    return { id: message.messageId, threadId, raw: { message } }
  }
}
