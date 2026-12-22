# Cloudflare Workers Example

[Cloudflare Workers](https://workers.cloudflare.com) 向けの実装例です。

Webhook でイベントを受信し、API クライアントで返信します。

> [!NOTE]
> API クライアントは `@mst-mkt/mixi2-application-sdk-ts/cloudflare` から import します。
> ローカルの開発サーバー (`cf dev`) からは mixi2 Application API を呼び出せないため、API クライアントの動作確認にはデプロイが必要です。

## セットアップ

`.dev.vars.example` を `.dev.vars` にコピーし、値を設定してください。

```bash
cp .dev.vars.example .dev.vars
```

## デプロイ

```bash
vp run deploy
```
