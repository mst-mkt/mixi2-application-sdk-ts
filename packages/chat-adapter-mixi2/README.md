# chat-adapter-mixi2

mixi2 adapter for [Chat SDK](https://chat-sdk.dev).

## Install

```sh
# npm
pnpm add chat-adapter-mixi2

# JSR
pnpm add jsr:@mst-mkt/chat-adapter-mixi2
```

## Usage

```ts
import { Chat } from 'chat'
import { createMixi2Adapter } from 'chat-adapter-mixi2'

const bot = new Chat({
  userName: 'your_bot_username',
  adapters: {
    mixi2: createMixi2Adapter({
      mode: 'webhook',
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      signaturePublicKey: SIGNATURE_PUBLIC_KEY,
      threadTypes: ['message'],
    }),
  },
})
```

On Cloudflare Workers, import from `chat-adapter-mixi2/cloudflare` instead.

## Configuration

| Option               | Description                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `threadTypes`        | Conversations to handle. Only `'message'` is available                                                 |
| `mode`               | `'webhook'` (default) or `'stream'`. Stream mode runs on Node.js only and starts in `bot.initialize()` |
| `clientId`           | Client ID of the mixi2 application                                                                     |
| `clientSecret`       | Client secret of the mixi2 application                                                                 |
| `signaturePublicKey` | Public key for verifying webhook signatures. Webhook mode only                                         |
| `client`             | Existing mixi2 API client, instead of `clientId` and `clientSecret`. Webhook mode only                 |
| `authenticator`      | Authenticator used by `client`                                                                         |
| `logger`             | Logger (defaults to the logger of the Chat instance)                                                   |

## Features

| Feature          | Supported | Details                                        |
| ---------------- | --------- | ---------------------------------------------- |
| Receive messages | Yes       |                                                |
| Post messages    | Yes       | Split into messages of up to 1,000 code points |
| Receive files    | Yes       | Images and videos                              |
| Post files       | Yes       | One image or video per message                 |
| Streaming        | Yes       | Accumulates the stream, then posts once        |
| Message history  | Yes       | Cached in the state adapter                    |
| User lookup      | Yes       |                                                |
| Edit, delete     | No        |                                                |
| Reactions        | No        |                                                |
| Typing indicator | No        |                                                |
| Open DM          | No        | mixi2 applications cannot start DMs            |

## Notes

- mixi2 treats text and files as separate messages.
  - Posting text with a file sends two messages.
  - Text and files from users also arrive as two messages. Set `concurrency: 'queue'` so that Chat SDK does not drop the second one.
- Look up users with `bot.getAdapter('mixi2').getUser()`, because `bot.getUser()` cannot infer the adapter from a mixi2 user ID.
