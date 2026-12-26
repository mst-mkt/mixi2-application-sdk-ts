## @mst-mkt/mixi2-application-sdk-ts@1.2.0

### Export message schemas and JSON types

Each exported message and enum now comes with its schema (`ChatMessageSchema`) and its JSON type (`ChatMessageJson`).
Pass them to `toJson` from `@bufbuild/protobuf` to convert a message into a JSON-safe value.

```ts
import { toJson } from '@bufbuild/protobuf'
import { ChatMessageSchema, type ChatMessageJson } from '@mst-mkt/mixi2-application-sdk-ts'

const json: ChatMessageJson = toJson(ChatMessageSchema, message)
```

## @mst-mkt/mixi2-application-sdk-ts@1.1.0

### Add `@mst-mkt/mixi2-application-sdk-ts/cloudflare` entry point

`createMixi2Client` from this entry works on Cloudflare Workers without a custom transport.

### Update dependencies

Bump `@bufbuild/protobuf` to `^2.17.0` and `@connectrpc/connect`, `@connectrpc/connect-node` to `^2.4.2`.

### Return `401` for malformed webhook signatures

`createWebhookHandler` returned `500` when the signature was not valid Base64.
On Cloudflare Workers, it also did so when the signature was not 64 bytes long.

## @mst-mkt/mixi2-application-sdk-ts@1.0.1

### Patch Changes

- [`18f3d04`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/18f3d047a7a9895c05f8b96aa4a1e841f3633ebb) Thanks [@mst-mkt](https://github.com/mst-mkt)! - Update dependencies.
  Bump `@bufbuild/protobuf` to `^2.16.0` and `@connectrpc/connect`, `@connectrpc/connect-node` to `^2.2.0`.

## @mst-mkt/mixi2-application-sdk-ts@1.0.0

### Major Changes

- [#72](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/72) [`2fc38ba`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/2fc38ba2b6e4326b0b681e03c106c46510394c9e) Thanks [@github-actions](https://github.com/apps/github-actions)! - Update mixi2 API to v1.2.0.
  Add Community Plugin implementation and documentation.

- [`5a0d55a`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/5a0d55a9a28e50bcdd02fa6eaedfc582e0a95b1a) Thanks [@mst-mkt](https://github.com/mst-mkt)! - BREAKING: drop support for Node.js < 22.
  Bump `engines.node` to `>=22` since Node.js 18 / 20 have reached end-of-life.

### Patch Changes

- [`7ed21c0`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/7ed21c0c8dcbc2acd097c0b7130e8c56d360d24a) Thanks [@mst-mkt](https://github.com/mst-mkt)! - fix: coalesce concurrent token fetches in `createAuthenticator`

- [`7f37378`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/7f37378f997b650b9a518f5cb739f05f4fdb3e17) Thanks [@mst-mkt](https://github.com/mst-mkt)! - update dependencies

## @mst-mkt/mixi2-application-sdk-ts@0.5.1

### Patch Changes

- [`85977a7`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/85977a76f76d6926fa842b100fd85b19beb05656) Thanks [@mst-mkt](https://github.com/mst-mkt)! - Agent Skill (`skills/mixi2-application-sdk-ts/SKILL.md`) を含むリリースタグを発行し、`gh skill install mst-mkt/mixi2-application-sdk-ts` から取得できるようにする

## @mst-mkt/mixi2-application-sdk-ts@0.5.0

### Minor Changes

- [#23](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/23) [`32896b2`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/32896b24ae9ce4ad3a3d66ee400720796a8a1891) Thanks [@mst-mkt](https://github.com/mst-mkt)! - api: update to 1.1.0

## @mst-mkt/mixi2-application-sdk-ts@0.4.0

### Minor Changes

- [#15](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/15) [`51c3fd1`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/51c3fd172494c8534aa4febc427b919456a1f9d7) Thanks [@mst-mkt](https://github.com/mst-mkt)! - サブパス (`/auth`, `/client`, `/event`, `/event/webhook`, `/event/stream`) を廃止し、全てのエクスポートをパッケージルートに統合。生成コードの型、Enum も re-export するように変更。

### Patch Changes

- [#13](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/13) [`49263dd`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/49263dde5ba044413bd645b11b9820d7cea3d853) Thanks [@mst-mkt](https://github.com/mst-mkt)! - npm / JSR パッケージにドキュメントを含めるように変更

## @mst-mkt/mixi2-application-sdk-ts@0.3.0

### Minor Changes

- [`63f599b`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/63f599b9466f56332cf6aabed0d00489fc48a9f1) Thanks [@mst-mkt](https://github.com/mst-mkt)! - feat: カスタム Transport を指定できるように

## @mst-mkt/mixi2-application-sdk-ts@0.2.3

### Patch Changes

- [`7320fb6`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/7320fb6694f425d181ca0d91ad25e5f53e1c4cb0) Thanks [@mst-mkt](https://github.com/mst-mkt)! - internal refactoring: イベント処理ロジックの共通化と型定義の整理

## @mst-mkt/mixi2-application-sdk-ts@0.2.2

### Patch Changes

- [#7](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/7) [`c273675`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/c27367506dd24790ce3f2a42fe184670296bdbad) Thanks [@mst-mkt](https://github.com/mst-mkt)! - feat: Webhook ハンドラーに `syncHandling` オプションを追加し、デフォルトでイベントを非同期処理するように変更

- [#7](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/7) [`851a4a9`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/851a4a9e3825f1e89ddb84e5016d4d60e92ad43b) Thanks [@mst-mkt](https://github.com/mst-mkt)! - fix: ストリームウォッチャーの再接続ロジックを公式仕様に準拠させる

  - ストリームが正常終了した場合に再接続するよう修正
  - 成功した接続の後にリトライカウンターをリセットするよう修正

- [#7](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/7) [`c92aa1b`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/c92aa1b4e8fa12b98d3aaac1235aa246228b9172) Thanks [@mst-mkt](https://github.com/mst-mkt)! - fix: Webhook ハンドラーにリクエストボディ読み取りエラー (500) と protobuf パースエラー (400) のレスポンスを追加

## @mst-mkt/mixi2-application-sdk-ts@0.2.1

### Patch Changes

- [#5](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/5) [`8b82e63`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/8b82e63c78705acbba5477c5d3739d525e088960) Thanks [@mst-mkt](https://github.com/mst-mkt)! - 公開関数・型に `@param` / `@returns` / `@example` などの詳細な JSDoc を追加

- [#5](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/5) [`529b561`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/529b5610f2dc463c166817d736d1068ebf1fbd51) Thanks [@mst-mkt](https://github.com/mst-mkt)! - JSR ドキュメントスコア改善のため、エクスポートされた型・定数・関数に JSDoc コメントを追加

- [#5](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/5) [`b830659`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/b8306590e068a5b5423f998b2b06046d7b76ca24) Thanks [@mst-mkt](https://github.com/mst-mkt)! - JSDoc コメントを日本語化

- [#5](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/5) [`366f6f3`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/366f6f38801c03ae12cffe3725bbfaaa812ac590) Thanks [@mst-mkt](https://github.com/mst-mkt)! - JSR ドキュメントスコア改善のため、各モジュールエントリポイントに `@module` JSDoc コメントを追加

## @mst-mkt/mixi2-application-sdk-ts@0.2.0

### Minor Changes

- [#4](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/4) [`65edb71`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/65edb715c67fccc55a8b79dfada4d72cc34459a5) Thanks [@mst-mkt](https://github.com/mst-mkt)! - イベントハンドラーを宣言的に定義できる `createEventHandler` を追加しました。イベントタイプごとにハンドラーを指定でき、型安全にイベントを処理できます。

- [#2](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/2) [`dbe6789`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/dbe6789940cb6a50480ace3111e4dfd97d6ba20e) Thanks [@mst-mkt](https://github.com/mst-mkt)! - gRPC transport の生成を SDK 内部に移動し、`createMixi2Client` / `createStreamWatcher` に `authenticator` を渡すだけで利用できるようにしました。`@connectrpc/connect-node` への直接依存は不要になります。

- [#2](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/2) [`70e1105`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/70e11054819bb7b45a11fd4d7f4b52e746599e3f) Thanks [@mst-mkt](https://github.com/mst-mkt)! - `@bufbuild/protobuf` と `@connectrpc/connect` を peerDependencies から dependencies に移動し、SDK のインストールだけで利用可能にしました。

### Patch Changes

- [#2](https://github.com/mst-mkt/mixi2-application-sdk-ts/pull/2) [`ea2b27f`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/ea2b27f91c4d45e02d2750be2074e6ad8b7ed198) Thanks [@mst-mkt](https://github.com/mst-mkt)! - ストリーム接続のベース URL を 正しいストリーム用 (`application-stream.mixi.social`) に修正しました。

## @mst-mkt/mixi2-application-sdk-ts@0.1.1

### Patch Changes

- [`1dbb797`](https://github.com/mst-mkt/mixi2-application-sdk-ts/commit/1dbb7977109d2366e1b279b7f0de15026ec99604) Thanks [@mst-mkt](https://github.com/mst-mkt)! - トークンエンドポイントと API エンドポイントにデフォルト URL を追加
