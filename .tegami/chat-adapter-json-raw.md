---
packages:
  group:chat-adapter-mixi2: minor
---

## Breaking: store `Message.raw` in the protobuf JSON format

`Message.raw` can now be serialized to JSON.
It holds `ChatMessageJson` and `UserJson` instead of `ChatMessage` and `User`.
