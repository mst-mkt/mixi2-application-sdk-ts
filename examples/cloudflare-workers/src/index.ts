import {
  createAuthenticator,
  createEventHandler,
  createWebhookHandler,
} from '@mst-mkt/mixi2-application-sdk-ts'
import { createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts/cloudflare'
import { env } from 'cloudflare:workers'

const authenticator = createAuthenticator({
  clientId: env.CLIENT_ID,
  clientSecret: env.CLIENT_SECRET,
})

const client = createMixi2Client({ authenticator })

const eventHandler = createEventHandler({
  chatMessageReceived: async ({ message }) => {
    if (message === undefined) return

    await client.sendChatMessage({
      roomId: message.roomId,
      text: 'Hello from Cloudflare Workers',
    })
  },
  postCreated: async ({ post }) => {
    if (post === undefined) return

    await client.createPost({
      text: 'Hello from Cloudflare Workers',
      inReplyToPostId: post.postId,
    })
  },
})

const webhookHandler = createWebhookHandler(
  { signaturePublicKey: env.SIGNATURE_PUBLIC_KEY, syncHandling: true },
  eventHandler,
)

export default {
  fetch: async (request: Request) => {
    if (request.method === 'GET') return new Response('OK')

    return webhookHandler(request)
  },
}
