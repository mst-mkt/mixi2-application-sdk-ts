import { toJson } from '@bufbuild/protobuf'
import { createMemoryState } from '@chat-adapter/state-memory'
import type { ChatMessage, EventHandler, User } from '@mst-mkt/mixi2-application-sdk-ts'
import {
  ChatMessageSchema,
  createAuthenticator,
  createMixi2Client,
  createWebhookHandler,
  EventType,
  MediaType,
  UserAccessLevel,
  UserSchema,
  UserVisibility,
} from '@mst-mkt/mixi2-application-sdk-ts'
import type { AdapterPostableMessage, FileUpload, Logger, StreamChunk } from 'chat'
import { Chat, Message, NotImplementedError } from 'chat'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { Mixi2Adapter } from './adapter'
import { uploadMedia } from './media'
import type { Mixi2RawMessage, WatchStream } from './types'

type Event = Parameters<EventHandler['handle']>[0]

vi.mock(import('@mst-mkt/mixi2-application-sdk-ts'), async (importOriginal) => ({
  ...(await importOriginal()),
  createWebhookHandler: vi.fn<typeof createWebhookHandler>(
    () => async () => new Response(null, { status: 204 }),
  ),
}))

vi.mock(import('./media'), () => ({
  uploadMedia: vi.fn<typeof uploadMedia>(async () => 'test-media-id'),
}))

const TEST_PUBLIC_KEY = 'test-public-key'
const TEST_ROOM_ID = 'test-room-id'
const TEST_THREAD_ID = `mixi2:message:${TEST_ROOM_ID}`

const TEST_MESSAGE = {
  $typeName: 'social.mixi.application.model.v1.ChatMessage',
  roomId: TEST_ROOM_ID,
  messageId: 'test-message-id',
  creatorId: 'test-user-id',
  text: 'test message',
  createdAt: { $typeName: 'google.protobuf.Timestamp', seconds: 1_700_000_000n, nanos: 0 },
  mediaList: [],
} satisfies ChatMessage

const TEST_USER = {
  $typeName: 'social.mixi.application.model.v1.User',
  userId: 'test-user-id',
  isDisabled: false,
  name: 'test-user-name',
  displayName: 'Test User',
  profile: '',
  visibility: UserVisibility.VISIBLE,
  accessLevel: UserAccessLevel.PUBLIC,
} satisfies User

const TEST_RAW_MESSAGE = {
  message: toJson(ChatMessageSchema, TEST_MESSAGE),
  issuer: toJson(UserSchema, TEST_USER),
} satisfies Mixi2RawMessage

const TEST_FILE = {
  data: new Uint8Array([1, 2, 3]),
  filename: 'test.png',
  mimeType: 'image/png',
} satisfies FileUpload

const TEST_MESSAGE_EVENT = {
  $typeName: 'social.mixi.application.model.v1.Event',
  eventId: 'test-event-id',
  eventType: EventType.CHAT_MESSAGE_RECEIVED,
  body: {
    case: 'chatMessageReceivedEvent',
    value: {
      $typeName: 'social.mixi.application.model.v1.ChatMessageReceivedEvent',
      eventReasonList: [],
      message: TEST_MESSAGE,
      issuer: TEST_USER,
    },
  },
} satisfies Event

const createTestLogger = () => {
  const error = vi.fn<Logger['error']>()
  const logger: Logger = {
    child: () => logger,
    debug: () => {},
    info: () => {},
    warn: () => {},
    error,
  }

  return { logger, error }
}

const setup = async (config: { logger?: Logger; watchStream?: WatchStream } = {}) => {
  const authenticator = createAuthenticator({
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
  })
  const client = createMixi2Client({ authenticator })
  const sendChatMessage = vi.spyOn(client, 'sendChatMessage')
  const { watchStream, ...options } = config
  const adapter = new Mixi2Adapter({
    client,
    authenticator,
    threadTypes: ['message'],
    ...options,
    ...(watchStream === undefined
      ? { mode: 'webhook', signaturePublicKey: TEST_PUBLIC_KEY }
      : { mode: 'stream', watchStream }),
  })

  const chatLogger = createTestLogger()
  const chat = new Chat({
    userName: 'test-bot',
    adapters: { mixi2: adapter },
    state: createMemoryState(),
    logger: chatLogger.logger,
  })
  const processMessage = vi.spyOn(chat, 'processMessage').mockResolvedValue(undefined)
  await chat.initialize()

  return { adapter, authenticator, chat, chatLogger, client, processMessage, sendChatMessage }
}

const receive = async (adapter: Mixi2Adapter, event?: Event) => {
  const options = { waitUntil: () => {} }
  const response = await adapter.handleWebhook(new Request('http://localhost/'), options)

  const [config, handler] = vi.mocked(createWebhookHandler).mock.lastCall ?? []
  if (config === undefined || handler === undefined) {
    throw new Error('createWebhookHandler was not called')
  }
  if (event !== undefined) {
    await handler.handle(event)
  }

  return { config, options, response }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('thread id', () => {
  it('encode room id', async () => {
    const { adapter } = await setup()

    const threadId = adapter.encodeThreadId({ type: 'message', roomId: TEST_ROOM_ID })

    expect(threadId).toBe(TEST_THREAD_ID)
  })

  it('decode room id', async () => {
    const { adapter } = await setup()

    const decoded = adapter.decodeThreadId(TEST_THREAD_ID)

    expect(decoded).toEqual({ type: 'message', roomId: TEST_ROOM_ID })
  })

  it.each([
    ['other adapter', `slack:message:${TEST_ROOM_ID}`],
    ['unknown type', `mixi2:unknown:${TEST_ROOM_ID}`],
    ['missing room id', 'mixi2:message:'],
  ])('reject %s', async (_, threadId) => {
    const { adapter } = await setup()

    const decode = () => adapter.decodeThreadId(threadId)

    expect(decode).toThrow('Invalid mixi2 thread ID')
  })

  it('always dm', async () => {
    const { adapter } = await setup()

    const isDM = adapter.isDM(TEST_THREAD_ID)

    expect(isDM).toBe(true)
  })

  it('always private', async () => {
    const { adapter } = await setup()

    const visibility = adapter.getChannelVisibility(TEST_THREAD_ID)

    expect(visibility).toBe('private')
  })
})

describe('handleWebhook', () => {
  it('verify with public key', async () => {
    const { adapter } = await setup()

    const { config } = await receive(adapter)

    expect(config.signaturePublicKey).toBe(TEST_PUBLIC_KEY)
  })

  it('sync handling', async () => {
    const { adapter } = await setup()

    const { config } = await receive(adapter)

    expect(config.syncHandling).toBe(true)
  })

  it('return sdk response', async () => {
    const { adapter } = await setup()
    vi.mocked(createWebhookHandler).mockReturnValueOnce(
      async () => new Response(null, { status: 401 }),
    )

    const { response } = await receive(adapter)

    expect(response.status).toBe(401)
  })

  it('dispatch message to room thread', async () => {
    const { adapter, processMessage } = await setup()

    await receive(adapter, TEST_MESSAGE_EVENT)

    const [, threadId, message] = processMessage.mock.calls.at(0) ?? []
    expect(processMessage).toHaveBeenCalledOnce()
    expect(threadId).toBe(TEST_THREAD_ID)
    expect(message).toMatchObject({ id: 'test-message-id', text: 'test message' })
  })

  it('forward options', async () => {
    const { adapter, processMessage } = await setup()

    const { options } = await receive(adapter, TEST_MESSAGE_EVENT)

    const [, , , forwardedOptions] = processMessage.mock.calls.at(0) ?? []
    expect(forwardedOptions).toBe(options)
  })

  it('ignore event without message', async () => {
    const { adapter, processMessage } = await setup()
    const event = {
      ...TEST_MESSAGE_EVENT,
      body: {
        case: 'chatMessageReceivedEvent',
        value: {
          $typeName: 'social.mixi.application.model.v1.ChatMessageReceivedEvent',
          eventReasonList: [],
        },
      },
    } satisfies Event

    await receive(adapter, event)

    expect(processMessage).not.toHaveBeenCalled()
  })

  it('ignore post created event', async () => {
    const { adapter, processMessage } = await setup()
    const event = {
      ...TEST_MESSAGE_EVENT,
      eventType: EventType.POST_CREATED,
      body: {
        case: 'postCreatedEvent',
        value: {
          $typeName: 'social.mixi.application.model.v1.PostCreatedEvent',
          eventReasonList: [],
        },
      },
    } satisfies Event

    await receive(adapter, event)

    expect(processMessage).not.toHaveBeenCalled()
  })

  it('log sdk error with chat logger', async () => {
    const { adapter, chatLogger } = await setup()
    const { config } = await receive(adapter)

    config.onError?.(new Error('test sdk error'))

    expect(chatLogger.error).toHaveBeenCalledOnce()
  })

  it('log sdk error with configured logger', async () => {
    const configuredLogger = createTestLogger()
    const { adapter, chatLogger } = await setup({ logger: configuredLogger.logger })
    const { config } = await receive(adapter)

    config.onError?.(new Error('test sdk error'))

    expect(configuredLogger.error).toHaveBeenCalledOnce()
    expect(chatLogger.error).not.toHaveBeenCalled()
  })
})

describe('stream', () => {
  it('start on initialize', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})

    await setup({ watchStream })

    expect(watchStream).toHaveBeenCalledOnce()
  })

  it('ignore repeated initialize', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})
    const { adapter, chat } = await setup({ watchStream })

    await adapter.initialize(chat)

    expect(watchStream).toHaveBeenCalledOnce()
  })

  it('dispatch message to room thread', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})
    const { processMessage } = await setup({ watchStream })
    const [handler] = watchStream.mock.lastCall ?? []

    await handler?.handle(TEST_MESSAGE_EVENT)

    const [, threadId, message] = processMessage.mock.calls.at(0) ?? []
    expect(processMessage).toHaveBeenCalledOnce()
    expect(threadId).toBe(TEST_THREAD_ID)
    expect(message).toMatchObject({ id: 'test-message-id', text: 'test message' })
  })

  it('log sdk error with chat logger', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})
    const { chatLogger } = await setup({ watchStream })
    const [, options] = watchStream.mock.lastCall ?? []

    options?.onError(new Error('test sdk error'))

    expect(chatLogger.error).toHaveBeenCalledOnce()
  })

  it('stop on disconnect', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})
    const { adapter } = await setup({ watchStream })
    const [, options] = watchStream.mock.lastCall ?? []

    await adapter.disconnect()

    expect(options?.signal.aborted).toBe(true)
  })

  it('log stream failure', async () => {
    const watchStream = vi.fn<WatchStream>(() => Promise.reject(new Error('test stream failure')))
    const { adapter, chatLogger } = await setup({ watchStream })

    await adapter.disconnect()

    expect(chatLogger.error).toHaveBeenCalledWith('mixi2 event stream stopped', expect.any(Error))
  })

  it('reject webhook', async () => {
    const watchStream = vi.fn<WatchStream>(async () => {})
    const { adapter } = await setup({ watchStream })

    const handling = adapter.handleWebhook(new Request('http://localhost/'))

    await expect(handling).rejects.toThrow('not by webhook')
  })
})

describe('parseMessage', () => {
  it('convert chat message', async () => {
    const { adapter } = await setup()

    const parsed = adapter.parseMessage(TEST_RAW_MESSAGE)

    expect(parsed).toMatchObject({
      id: 'test-message-id',
      threadId: TEST_THREAD_ID,
      text: 'test message',
      raw: TEST_RAW_MESSAGE,
      author: {
        userId: 'test-user-id',
        userName: 'test-user-name',
        fullName: 'Test User',
        isBot: false,
        isMe: false,
      },
      metadata: { dateSent: new Date(1_700_000_000_000), edited: false },
      attachments: [],
    })
  })

  it('keep raw serializable to json', async () => {
    const { adapter } = await setup()

    const parsed = adapter.parseMessage(TEST_RAW_MESSAGE)
    const restored = Message.fromJSON<Mixi2RawMessage>(JSON.parse(JSON.stringify(parsed.toJSON())))

    expect(restored.raw).toEqual(parsed.raw)
    expect(adapter.parseMessage(restored.raw)).toMatchObject({
      id: 'test-message-id',
      metadata: { dateSent: new Date(1_700_000_000_000) },
    })
  })

  it('fallback without issuer', async () => {
    const { adapter } = await setup()

    const parsed = adapter.parseMessage({ message: TEST_RAW_MESSAGE.message })

    expect(parsed.author).toMatchObject({ userName: 'test-user-id', fullName: '' })
  })

  it('keep markdown symbols', async () => {
    const { adapter } = await setup()
    const message = { ...TEST_MESSAGE, text: '**test** _message_' } satisfies ChatMessage

    const parsed = adapter.parseMessage({ message: toJson(ChatMessageSchema, message) })

    expect(parsed.text).toBe('**test** _message_')
  })

  it('convert media to attachments', async () => {
    const { adapter } = await setup()
    const message = {
      ...TEST_MESSAGE,
      mediaList: [
        {
          $typeName: 'social.mixi.application.model.v1.Media',
          mediaType: MediaType.IMAGE,
          content: {
            case: 'image',
            value: {
              $typeName: 'social.mixi.application.model.v1.MediaImage',
              largeImageUrl: 'https://example.com/test-large.png',
              largeImageMimeType: 'image/png',
              largeImageWidth: 1200,
              largeImageHeight: 800,
              smallImageUrl: 'https://example.com/test-small.png',
              smallImageMimeType: 'image/png',
              smallImageWidth: 300,
              smallImageHeight: 200,
            },
          },
        },
        {
          $typeName: 'social.mixi.application.model.v1.Media',
          mediaType: MediaType.VIDEO,
          content: {
            case: 'video',
            value: {
              $typeName: 'social.mixi.application.model.v1.MediaVideo',
              videoUrl: 'https://example.com/test.mp4',
              videoMimeType: 'video/mp4',
              videoWidth: 1920,
              videoHeight: 1080,
              previewImageUrl: 'https://example.com/test-preview.png',
              previewImageMimeType: 'image/png',
              previewImageWidth: 480,
              previewImageHeight: 270,
              duration: 10,
            },
          },
        },
        {
          $typeName: 'social.mixi.application.model.v1.Media',
          mediaType: MediaType.UNSPECIFIED,
          content: { case: undefined },
        },
      ],
    } satisfies ChatMessage

    const parsed = adapter.parseMessage({ message: toJson(ChatMessageSchema, message) })

    expect(parsed.attachments).toEqual([
      {
        type: 'image',
        url: 'https://example.com/test-large.png',
        mimeType: 'image/png',
        width: 1200,
        height: 800,
      },
      {
        type: 'video',
        url: 'https://example.com/test.mp4',
        mimeType: 'video/mp4',
        width: 1920,
        height: 1080,
      },
    ])
  })
})

describe('postMessage', () => {
  it('send text to room', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })

    await adapter.postMessage(TEST_THREAD_ID, 'test message')

    expect(sendChatMessage).toHaveBeenCalledExactlyOnceWith({
      roomId: TEST_ROOM_ID,
      text: 'test message',
    })
  })

  it('return sent message', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })

    const result = await adapter.postMessage(TEST_THREAD_ID, 'test message')

    expect(result).toEqual({
      id: 'test-message-id',
      threadId: TEST_THREAD_ID,
      raw: { message: TEST_RAW_MESSAGE.message },
    })
  })

  it('send markdown as plain text', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })

    await adapter.postMessage(TEST_THREAD_ID, { markdown: '**test** _message_' })

    expect(sendChatMessage).toHaveBeenCalledExactlyOnceWith({
      roomId: TEST_ROOM_ID,
      text: 'test message',
    })
  })

  it('fail without returned message', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
    })

    const posting = adapter.postMessage(TEST_THREAD_ID, 'test message')

    await expect(posting).rejects.toThrow('returned no message')
  })

  it('reject invalid thread id', async () => {
    const { adapter, sendChatMessage } = await setup()

    const posting = adapter.postMessage(`slack:message:${TEST_ROOM_ID}`, 'test message')

    await expect(posting).rejects.toThrow('Invalid mixi2 thread ID')
    expect(sendChatMessage).not.toHaveBeenCalled()
  })

  it('reject attachments', async () => {
    const { adapter, sendChatMessage } = await setup()
    const message = {
      markdown: 'test message',
      attachments: [{ type: 'image', url: 'https://example.com/test.png' }],
    } satisfies AdapterPostableMessage

    const posting = adapter.postMessage(TEST_THREAD_ID, message)

    await expect(posting).rejects.toBeInstanceOf(NotImplementedError)
    expect(sendChatMessage).not.toHaveBeenCalled()
  })

  it('send text and file separately', async () => {
    const { adapter, authenticator, client, sendChatMessage } = await setup()
    const mediaMessage = {
      ...TEST_MESSAGE,
      messageId: 'test-media-message-id',
    } satisfies ChatMessage
    sendChatMessage
      .mockResolvedValueOnce({
        $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
        message: TEST_MESSAGE,
      })
      .mockResolvedValueOnce({
        $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
        message: mediaMessage,
      })

    const result = await adapter.postMessage(TEST_THREAD_ID, {
      markdown: 'test message',
      files: [TEST_FILE],
    })

    expect(uploadMedia).toHaveBeenCalledExactlyOnceWith(client, authenticator, TEST_FILE)
    expect(sendChatMessage.mock.calls).toEqual([
      [{ roomId: TEST_ROOM_ID, text: 'test message' }],
      [{ roomId: TEST_ROOM_ID, mediaId: 'test-media-id' }],
    ])
    expect(result.id).toBe('test-media-message-id')
  })

  it('send file without text', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })

    await adapter.postMessage(TEST_THREAD_ID, { markdown: '', files: [TEST_FILE] })

    expect(sendChatMessage).toHaveBeenCalledExactlyOnceWith({
      roomId: TEST_ROOM_ID,
      mediaId: 'test-media-id',
    })
  })

  it('send nothing when upload fails', async () => {
    const { adapter, sendChatMessage } = await setup()
    vi.mocked(uploadMedia).mockRejectedValueOnce(new Error('test upload failure'))

    const posting = adapter.postMessage(TEST_THREAD_ID, {
      markdown: 'test message',
      files: [TEST_FILE],
    })

    await expect(posting).rejects.toThrow('test upload failure')
    expect(sendChatMessage).not.toHaveBeenCalled()
  })

  it('reject multiple files', async () => {
    const { adapter, sendChatMessage } = await setup()

    const posting = adapter.postMessage(TEST_THREAD_ID, {
      markdown: 'test message',
      files: [TEST_FILE, TEST_FILE],
    })

    await expect(posting).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(uploadMedia).not.toHaveBeenCalled()
    expect(sendChatMessage).not.toHaveBeenCalled()
  })

  it('reject empty text', async () => {
    const { adapter, sendChatMessage } = await setup()

    const posting = adapter.postMessage(TEST_THREAD_ID, ' \n ')

    await expect(posting).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(sendChatMessage).not.toHaveBeenCalled()
  })

  it('split text over limit', async () => {
    const { adapter, sendChatMessage } = await setup()
    sendChatMessage
      .mockResolvedValueOnce({
        $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
        message: TEST_MESSAGE,
      })
      .mockResolvedValueOnce({
        $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
        message: { ...TEST_MESSAGE, messageId: 'test-last-message-id' },
      })

    const sent = await adapter.postMessage(TEST_THREAD_ID, 'a'.repeat(1001))

    expect(sendChatMessage.mock.calls).toEqual([
      [{ roomId: TEST_ROOM_ID, text: 'a'.repeat(1000) }],
      [{ roomId: TEST_ROOM_ID, text: 'a' }],
    ])
    expect(sent.id).toBe('test-last-message-id')
  })
})

describe('stream', () => {
  it('send streamed text as one message', async () => {
    const { chat, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })
    const textStream = (async function* () {
      yield 'test '
      yield { type: 'task_update', id: 'test-task-id', title: 'test task', status: 'complete' }
      yield { type: 'markdown_text', text: '**message**' }
    })() satisfies AsyncIterable<string | StreamChunk>

    await chat.thread(TEST_THREAD_ID).post(textStream)

    expect(sendChatMessage).toHaveBeenCalledExactlyOnceWith({
      roomId: TEST_ROOM_ID,
      text: 'test message',
    })
  })
})

describe('history', () => {
  it('keep sent message', async () => {
    const { chat, sendChatMessage } = await setup()
    sendChatMessage.mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
      message: TEST_MESSAGE,
    })

    await chat.thread(TEST_THREAD_ID).post('test message')

    const { messages } = await chat.history.thread.list(TEST_THREAD_ID)
    expect(messages).toMatchObject([{ id: 'test-message-id' }])
  })
})

describe('unsupported features', () => {
  it.each([
    [
      'editMessage',
      (adapter: Mixi2Adapter) =>
        adapter.editMessage(TEST_THREAD_ID, 'test-message-id', 'test message'),
    ],
    [
      'deleteMessage',
      (adapter: Mixi2Adapter) => adapter.deleteMessage(TEST_THREAD_ID, 'test-message-id'),
    ],
    [
      'addReaction',
      (adapter: Mixi2Adapter) => adapter.addReaction(TEST_THREAD_ID, 'test-message-id', 'heart'),
    ],
    [
      'removeReaction',
      (adapter: Mixi2Adapter) => adapter.removeReaction(TEST_THREAD_ID, 'test-message-id', 'heart'),
    ],
  ])('%s not implemented', async (_, call) => {
    const { adapter } = await setup()

    const calling = call(adapter)

    await expect(calling).rejects.toBeInstanceOf(NotImplementedError)
  })

  it('startTyping does nothing', async () => {
    const { adapter } = await setup()

    const typing = adapter.startTyping(TEST_THREAD_ID)

    await expect(typing).resolves.toBeUndefined()
  })
})

describe('getUser', () => {
  it('return user info', async () => {
    const { adapter, client } = await setup()
    const getUsers = vi.spyOn(client, 'getUsers').mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.GetUsersResponse',
      users: [
        {
          ...TEST_USER,
          userAvatar: {
            $typeName: 'social.mixi.application.model.v1.UserAvatar',
            largeImageUrl: 'https://example.com/test-avatar-large.png',
            largeImageMimeType: 'image/png',
            largeImageWidth: 400,
            largeImageHeight: 400,
            smallImageUrl: 'https://example.com/test-avatar-small.png',
            smallImageMimeType: 'image/png',
            smallImageWidth: 100,
            smallImageHeight: 100,
          },
        },
      ],
    })

    const user = await adapter.getUser('test-user-id')

    expect(getUsers).toHaveBeenCalledExactlyOnceWith({ userIdList: ['test-user-id'] })
    expect(user).toEqual({
      userId: 'test-user-id',
      userName: 'test-user-name',
      fullName: 'Test User',
      isBot: false,
      avatarUrl: 'https://example.com/test-avatar-large.png',
    })
  })

  it('return null for unknown user', async () => {
    const { adapter, client } = await setup()
    vi.spyOn(client, 'getUsers').mockResolvedValueOnce({
      $typeName: 'social.mixi.application.service.application_api.v1.GetUsersResponse',
      users: [],
    })

    const user = await adapter.getUser('test-unknown-user-id')

    expect(user).toBeNull()
  })
})

describe('fetchThread', () => {
  it('dm thread info', async () => {
    const { adapter } = await setup()

    const thread = await adapter.fetchThread(TEST_THREAD_ID)

    expect(thread).toEqual({
      id: TEST_THREAD_ID,
      channelId: TEST_THREAD_ID,
      channelVisibility: 'private',
      isDM: true,
      metadata: {},
    })
  })
})
