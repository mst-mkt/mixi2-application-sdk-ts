## chat-adapter-mixi2@0.2.0

### Breaking: store `Message.raw` in the protobuf JSON format

`Message.raw` can now be serialized to JSON.
It holds `ChatMessageJson` and `UserJson` instead of `ChatMessage` and `User`.

## @mst-mkt/chat-adapter-mixi2@0.1.0

### Initial release

[Chat SDK](https://chat-sdk.dev) adapter for mixi2.
