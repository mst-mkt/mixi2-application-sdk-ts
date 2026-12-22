# Cloudflare Workers

Cloudflare Workers へのデプロイ例です。イベントの受信には Webhook を使用します。

## プロジェクトの作成

Cloudflare Workers のプロジェクトを作成します。

```bash
pnpm dlx cf init my-worker --package-manager pnpm
```

## 環境変数

以下の環境変数を Secrets として設定してください。

| 変数名                 | 説明                                |
| ---------------------- | ----------------------------------- |
| `SIGNATURE_PUBLIC_KEY` | Webhook 署名検証用の Ed25519 公開鍵 |

API クライアントを利用する場合は、以下も必要です。

| 変数名          | 説明                    |
| --------------- | ----------------------- |
| `CLIENT_ID`     | OAuth 2.0 Client ID     |
| `CLIENT_SECRET` | OAuth 2.0 Client Secret |

## 実装例

Webhook でイベントを受信し、API クライアントで返信します。

> [!NOTE]
> API クライアントは `@mst-mkt/mixi2-application-sdk-ts/cloudflare` から import します。
> これは Cloudflare Workers が `node:http2` をサポートしていないためです。

```typescript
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
```

### `cloudflare.config.ts`

```typescript
import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    compatibilityDate: '2026-12-16',
    env: {
      CLIENT_ID: bindings.secret(),
      CLIENT_SECRET: bindings.secret(),
      SIGNATURE_PUBLIC_KEY: bindings.secret(),
    },
  },
})
```

## 注意事項

### `syncHandling: true` が必須

Cloudflare Workers はレスポンス返却後にプロセスが終了するため、Webhook ハンドラーの `syncHandling` を `true` に設定する必要があります。`false` (デフォルト) の場合、イベント処理が完了する前にプロセスが終了する可能性があります。

### API クライアントの制約

API クライアントは、`@mst-mkt/mixi2-application-sdk-ts/cloudflare` の `createMixi2Client` を使用してください。
Cloudflare Workers は `node:http2` をサポートしていないため、`@mst-mkt/mixi2-application-sdk-ts` の `createMixi2Client` は動作しません。

この API クライアントには、以下の制約があります。

- ローカルの開発サーバーからは API を呼び出せない
  - ローカルでは `fetch` が Cloudflare のネットワークを経由せず、HTTP/1.1 のまま mixi2 Application API に届いて拒否される
- API の処理中に起きたエラーは、種類と message を取得できず `Code.Unknown` になる
  - gRPC は [呼び出しの結果を応答の trailer で返す仕様](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md#responses) だが、Cloudflare のネットワークで応答が HTTP/1.1 に変換されるときに trailer が失われる

### gRPC ストリーミングは使用不可

Cloudflare Workers では gRPC ストリーミングを利用できません。イベントの受信には Webhook を使用してください。

## API クライアントが動作する仕組み

mixi2 Application API は HTTP/2 で送られた gRPC だけを受け付けます。
一方、Cloudflare Workers のランタイムは HTTP/1.1 でしか送信できず、`node:http2` も使えません。

そこで、`@mst-mkt/mixi2-application-sdk-ts/cloudflare` の API クライアントは、gRPC のリクエストを `fetch` で送信します。
`fetch` 自体は HTTP/1.1 で送信しますが、デプロイした Worker の `fetch` は Cloudflare のネットワークを経由するため、mixi2 Application API には HTTP/2 で届きます。

```mermaid
flowchart LR
  worker["Worker"] -- HTTP/1.1 --> network["Cloudflare のネットワーク"] -- HTTP/2 --> api["mixi2 Application API"]
```

Cloudflare のネットワークは、オリジンが HTTP/2 に対応していれば、HTTP/2 で接続します。
gRPC のメッセージはリクエストの body に入っているので、HTTP/2 に変換されても、そのまま mixi2 Application API に届きます。

この挙動は [workerd のメンテナの発言](https://github.com/cloudflare/workerd/issues/6455#issuecomment-4150474480) と実際の動作で確認しています。
