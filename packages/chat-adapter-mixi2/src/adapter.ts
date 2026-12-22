import type { Mixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { createEventHandler, createWebhookHandler } from '@mst-mkt/mixi2-application-sdk-ts'
import type { Adapter, ChatInstance, Logger } from 'chat'
import { ChatError, ConsoleLogger, Message, NotImplementedError } from 'chat'

import { Mixi2FormatConverter } from './format-converter'
import type { Mixi2AdapterOptions, Mixi2RawMessage, Mixi2ThreadId } from './types'
import { countCodePoints, hasFiles, timestampToDate } from './utils'

const ADAPTER_NAME = 'mixi2'
const MAX_MESSAGE_LENGTH = 1000

type Base = Adapter<Mixi2ThreadId, Mixi2RawMessage>

/** Chat SDK adapter for mixi2 */
export class Mixi2Adapter implements Base {
  readonly name: string = ADAPTER_NAME
  readonly userName: string

  private readonly client: Mixi2Client
  private readonly signaturePublicKey: string
  private readonly converter = new Mixi2FormatConverter()
  private readonly customLogger: Logger | undefined
  private logger: Logger
  private chat: ChatInstance | null = null

  constructor(config: Mixi2AdapterOptions) {
    this.client = config.client
    this.signaturePublicKey = config.signaturePublicKey
    this.userName = config.userName ?? 'mixi2-bot'
    this.customLogger = config.logger
    this.logger = config.logger ?? new ConsoleLogger('info', ADAPTER_NAME)
  }

  readonly initialize: Base['initialize'] = async (chat) => {
    this.chat = chat
    this.logger = this.customLogger ?? chat.getLogger(ADAPTER_NAME)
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

  readonly handleWebhook: Base['handleWebhook'] = async (request, options) => {
    const chat = this.chat
    if (chat === null) {
      throw new Error('mixi2 adapter is not initialized')
    }

    const eventHandler = createEventHandler({
      chatMessageReceived: ({ message, issuer }) => {
        if (message === undefined) return

        const parsed = this.parseMessage({ message, issuer })
        chat.processMessage(this, parsed.threadId, parsed, options).catch(() => undefined)
      },
    })

    const webhookHandler = createWebhookHandler(
      {
        signaturePublicKey: this.signaturePublicKey,
        syncHandling: true,
        onError: (error) => this.logger.error('Failed to handle mixi2 event', error),
      },
      eventHandler,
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
        isBot: 'unknown',
        isMe: false,
      },
      metadata: {
        dateSent: timestampToDate(message.createdAt),
        edited: false,
      },
      attachments: [],
    })
  }

  readonly postMessage: Base['postMessage'] = async (threadId, message) => {
    const { roomId } = this.decodeThreadId(threadId)
    if (hasFiles(message)) {
      throw new NotImplementedError('mixi2 adapter does not support sending files yet', 'files')
    }

    const text = this.converter.renderPostable(message)
    if (text.trim() === '') {
      throw new ChatError('mixi2 cannot send a message with empty text', 'VALIDATION_ERROR')
    }
    if (countCodePoints(text) > MAX_MESSAGE_LENGTH) {
      throw new ChatError(
        `mixi2 cannot send a message longer than ${MAX_MESSAGE_LENGTH} characters`,
        'VALIDATION_ERROR',
      )
    }

    const response = await this.client.sendChatMessage({ roomId, text })
    if (response.message === undefined) {
      throw new Error('mixi2 API returned no message for SendChatMessage')
    }

    return {
      id: response.message.messageId,
      threadId,
      raw: { message: response.message },
    }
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
    isDM: true,
    metadata: {},
  })

  readonly startTyping: Base['startTyping'] = async () => {}

  readonly renderFormatted: Base['renderFormatted'] = (content) => {
    return this.converter.fromAst(content)
  }
}
