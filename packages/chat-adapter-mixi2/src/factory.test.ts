import type { Mixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { createAuthenticator, createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { describe, expect, it, vi } from 'vite-plus/test'

import { createAdapter } from './factory'

const TEST_CONFIG = {
  signaturePublicKey: 'test-public-key',
  threadTypes: ['message'],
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

  return { client, sendChatMessage }
}

describe('createAdapter', () => {
  it('use given client', async () => {
    const { client, sendChatMessage } = createTestClient()
    const createClient = vi.fn<(config: { authenticator: unknown }) => Mixi2Client>()
    const adapter = createAdapter({ ...TEST_CONFIG, client }, createClient)

    await adapter.postMessage('mixi2:message:test-room-id', 'test message')

    expect(createClient).not.toHaveBeenCalled()
    expect(sendChatMessage).toHaveBeenCalledOnce()
  })

  it('create client from credentials', async () => {
    const { client, sendChatMessage } = createTestClient()
    const createClient = vi.fn<(config: { authenticator: unknown }) => Mixi2Client>(() => client)
    const adapter = createAdapter(
      { ...TEST_CONFIG, clientId: 'test-client-id', clientSecret: 'test-client-secret' },
      createClient,
    )

    await adapter.postMessage('mixi2:message:test-room-id', 'test message')

    expect(createClient).toHaveBeenCalledOnce()
    expect(sendChatMessage).toHaveBeenCalledOnce()
  })
})
