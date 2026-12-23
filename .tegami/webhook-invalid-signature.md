---
packages:
  group:mixi2-application-sdk-ts: patch
---

## Return `401` for malformed webhook signatures

`createWebhookHandler` returned `500` when the signature was not valid Base64.
On Cloudflare Workers, it also did so when the signature was not 64 bytes long.
