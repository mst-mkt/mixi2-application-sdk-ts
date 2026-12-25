---
packages:
  group:mixi2-application-sdk-ts: minor
---

## Export message schemas and JSON types

Each exported message and enum now comes with its schema (`ChatMessageSchema`) and its JSON type (`ChatMessageJson`).
Pass them to `toJson` from `@bufbuild/protobuf` to convert a message into a JSON-safe value.

```ts
import { toJson } from '@bufbuild/protobuf'
import { ChatMessageSchema, type ChatMessageJson } from '@mst-mkt/mixi2-application-sdk-ts'

const json: ChatMessageJson = toJson(ChatMessageSchema, message)
```
