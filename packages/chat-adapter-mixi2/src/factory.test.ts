import { createMemoryState } from '@chat-adapter/state-memory'
import type {
  createStreamWatcher,
  Mixi2Client,
  StreamWatcher,
} from '@mst-mkt/mixi2-application-sdk-ts'
import { createAuthenticator, createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { Chat } from 'chat'
import { describe, expect, it, vi } from 'vite-plus/test'

import { createAdapter } from './factory'

const TEST_WEBHOOK_CONFIG = {
  mode: 'webhook',
  signaturePublicKey: 'test-public-key',
  threadTypes: ['message'],
} as const

const TEST_STREAM_CONFIG = {
  mode: 'stream',
  threadTypes: ['message'],
  clientId: 'test-client-id',
  clientSecret: 'test-client-secret',
} as const

const createTestClient = () => {
  const authenticator = createAuthenticator({
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
  })
  const client = createMixi2Client({ authenticator })
  const sendChatMessage = vi.spyOn(client, 'sendChatMessage').mockResolvedValue({
    $typeName: 'social.mixi.application.service.application_api.v1.SendChatMessageResponse',
    message: {
      $typeName: 'social.mixi.application.model.v1.ChatMessage',
      roomId: 'test-room-id',
      messageId: 'test-message-id',
      creatorId: 'test-user-id',
      text: 'test message',
      mediaList: [],
    },
  })

  return { authenticator, client, sendChatMessage }
}

describe('createAdapter', () => {
  it('use given client', async () => {
    const { authenticator, client, sendChatMessage } = createTestClient()
    const createClient = vi.fn<(config: { authenticator: unknown }) => Mixi2Client>()
    const adapter = createAdapter(
      { ...TEST_WEBHOOK_CONFIG, client, authenticator },
      { createClient },
    )

    await adapter.postMessage('mixi2:message:test-room-id', 'test message')

    expect(createClient).not.toHaveBeenCalled()
    expect(sendChatMessage).toHaveBeenCalledOnce()
  })

  it('create client from credentials', async () => {
    const { client, sendChatMessage } = createTestClient()
    const createClient = vi.fn<(config: { authenticator: unknown }) => Mixi2Client>(() => client)
    const adapter = createAdapter(
      { ...TEST_WEBHOOK_CONFIG, clientId: 'test-client-id', clientSecret: 'test-client-secret' },
      { createClient },
    )

    await adapter.postMessage('mixi2:message:test-room-id', 'test message')

    expect(createClient).toHaveBeenCalledOnce()
    expect(sendChatMessage).toHaveBeenCalledOnce()
  })

  it('watch stream with credentials', async () => {
    const { client } = createTestClient()
    const watch = vi.fn<StreamWatcher['watch']>(async () => {})
    const createWatcher = vi.fn<typeof createStreamWatcher>(() => ({ watch }))
    const adapter = createAdapter(TEST_STREAM_CONFIG, {
      createClient: () => client,
      createStreamWatcher: createWatcher,
    })
    const chat = new Chat({
      userName: 'test-bot',
      adapters: { mixi2: adapter },
      state: createMemoryState(),
      logger: 'silent',
    })

    await chat.initialize()

    expect(createWatcher).toHaveBeenCalledExactlyOnceWith(
      { authenticator: expect.anything(), onError: expect.any(Function) },
      expect.anything(),
    )
    expect(watch).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal))
  })

  it('reject stream without stream support', () => {
    const { client } = createTestClient()
    const createClient = vi.fn<(config: { authenticator: unknown }) => Mixi2Client>(() => client)

    const creating = () => createAdapter(TEST_STREAM_CONFIG, { createClient })

    expect(creating).toThrow('only available on Node.js')
    expect(createClient).not.toHaveBeenCalled()
  })
})
