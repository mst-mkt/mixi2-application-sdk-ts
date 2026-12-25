/**
 * mixi2 Application SDK for TypeScript
 *
 * 認証・APIクライアント・イベントハンドリングを提供する
 *
 * @module
 */

// auth
export { createAuthenticator, createAuthInterceptor } from './auth'
export type { AuthConfig, Authenticator } from './auth'

// client
export { createMixi2Client } from './client'
export type { ClientConfig, Mixi2Client } from './client'

// constants
export { DEFAULT_BASE_URL, DEFAULT_TOKEN_URL, DEFAULT_STREAM_BASE_URL } from './constants'

// transport
export type { TransportFactory } from './transport'

// event
export type { EventHandler, OnErrorHandler } from './event/types'
export { createEventHandler } from './event/handler'
export type { EventHandlers } from './event/handler'

// event/webhook
export { createWebhookHandler } from './event/webhook/handler'
export type { WebhookHandlerConfig } from './event/webhook/handler'

// event/stream
export { createStreamWatcher } from './event/stream/watcher'
export type { StreamWatcher, StreamWatcherConfig } from './event/stream/watcher'

// gen: model types
export type {
  PostCreatedEvent,
  PostCreatedEventJson,
  ChatMessageReceivedEvent,
  ChatMessageReceivedEventJson,
  CommunityMemberChangedEvent,
  CommunityMemberChangedEventJson,
  CommunityPluginManagedEvent,
  CommunityPluginManagedEventJson,
} from './gen/social/mixi/application/model/v1/event_pb'
export {
  PostCreatedEventSchema,
  ChatMessageReceivedEventSchema,
  CommunityMemberChangedEventSchema,
  CommunityPluginManagedEventSchema,
} from './gen/social/mixi/application/model/v1/event_pb'
export type {
  Post,
  PostJson,
  PostMedia,
  PostMediaJson,
  PostMediaImage,
  PostMediaImageJson,
  PostMediaVideo,
  PostMediaVideoJson,
  PostMask,
  PostMaskJson,
  PostStamp,
  PostStampJson,
} from './gen/social/mixi/application/model/v1/post_pb'
export {
  PostSchema,
  PostMediaSchema,
  PostMediaImageSchema,
  PostMediaVideoSchema,
  PostMaskSchema,
  PostStampSchema,
} from './gen/social/mixi/application/model/v1/post_pb'
export type {
  User,
  UserJson,
  UserAvatar,
  UserAvatarJson,
} from './gen/social/mixi/application/model/v1/user_pb'
export { UserSchema, UserAvatarSchema } from './gen/social/mixi/application/model/v1/user_pb'
export type {
  ChatMessage,
  ChatMessageJson,
} from './gen/social/mixi/application/model/v1/message_pb'
export { ChatMessageSchema } from './gen/social/mixi/application/model/v1/message_pb'
export type {
  Media,
  MediaJson,
  MediaImage,
  MediaImageJson,
  MediaVideo,
  MediaVideoJson,
  MediaStamp,
  MediaStampJson,
} from './gen/social/mixi/application/model/v1/media_pb'
export {
  MediaSchema,
  MediaImageSchema,
  MediaVideoSchema,
  MediaStampSchema,
} from './gen/social/mixi/application/model/v1/media_pb'
export type {
  OfficialStampSet,
  OfficialStampSetJson,
  OfficialStamp,
  OfficialStampJson,
  CommunityStampSet,
  CommunityStampSetJson,
  CommunityStamp,
  CommunityStampJson,
} from './gen/social/mixi/application/model/v1/stamp_pb'
export {
  OfficialStampSetSchema,
  OfficialStampSchema,
  CommunityStampSetSchema,
  CommunityStampSchema,
} from './gen/social/mixi/application/model/v1/stamp_pb'
export type {
  Community,
  CommunityJson,
  CommunityUsingApplication,
  CommunityUsingApplicationJson,
} from './gen/social/mixi/application/model/v1/community_pb'
export {
  CommunitySchema,
  CommunityUsingApplicationSchema,
} from './gen/social/mixi/application/model/v1/community_pb'
export type {
  ApplicationVersion,
  ApplicationVersionJson,
} from './gen/social/mixi/application/model/v1/application_pb'
export { ApplicationVersionSchema } from './gen/social/mixi/application/model/v1/application_pb'

// gen: const enums
export {
  EventType,
  EventTypeSchema,
  EventReason,
  EventReasonSchema,
} from './gen/social/mixi/application/const/v1/event_type_pb'
export type {
  EventTypeJson,
  EventReasonJson,
} from './gen/social/mixi/application/const/v1/event_type_pb'
export {
  LanguageCode,
  LanguageCodeSchema,
} from './gen/social/mixi/application/const/v1/language_code_pb'
export type { LanguageCodeJson } from './gen/social/mixi/application/const/v1/language_code_pb'
export { MediaType, MediaTypeSchema } from './gen/social/mixi/application/const/v1/media_type_pb'
export type { MediaTypeJson } from './gen/social/mixi/application/const/v1/media_type_pb'
export {
  PostAccessLevel,
  PostAccessLevelSchema,
} from './gen/social/mixi/application/const/v1/post_access_level_pb'
export type { PostAccessLevelJson } from './gen/social/mixi/application/const/v1/post_access_level_pb'
export {
  PostMaskType,
  PostMaskTypeSchema,
} from './gen/social/mixi/application/const/v1/post_mask_type_pb'
export type { PostMaskTypeJson } from './gen/social/mixi/application/const/v1/post_mask_type_pb'
export {
  PostMediaType,
  PostMediaTypeSchema,
} from './gen/social/mixi/application/const/v1/post_media_type_pb'
export type { PostMediaTypeJson } from './gen/social/mixi/application/const/v1/post_media_type_pb'
export {
  PostPublishingType,
  PostPublishingTypeSchema,
} from './gen/social/mixi/application/const/v1/post_publishing_type_pb'
export type { PostPublishingTypeJson } from './gen/social/mixi/application/const/v1/post_publishing_type_pb'
export {
  PostVisibility,
  PostVisibilitySchema,
} from './gen/social/mixi/application/const/v1/post_visibility_pb'
export type { PostVisibilityJson } from './gen/social/mixi/application/const/v1/post_visibility_pb'
export {
  StampSetType,
  StampSetTypeSchema,
} from './gen/social/mixi/application/const/v1/stamp_set_type_pb'
export type { StampSetTypeJson } from './gen/social/mixi/application/const/v1/stamp_set_type_pb'
export {
  UserAccessLevel,
  UserAccessLevelSchema,
} from './gen/social/mixi/application/const/v1/user_access_level_pb'
export type { UserAccessLevelJson } from './gen/social/mixi/application/const/v1/user_access_level_pb'
export {
  UserVisibility,
  UserVisibilitySchema,
} from './gen/social/mixi/application/const/v1/user_visibility_pb'
export type { UserVisibilityJson } from './gen/social/mixi/application/const/v1/user_visibility_pb'
export {
  ApplicationRequirement,
  ApplicationRequirementSchema,
} from './gen/social/mixi/application/const/v1/application_requirement_pb'
export type { ApplicationRequirementJson } from './gen/social/mixi/application/const/v1/application_requirement_pb'
export {
  CommunityAccessLevel,
  CommunityAccessLevelSchema,
} from './gen/social/mixi/application/const/v1/community_access_level_pb'
export type { CommunityAccessLevelJson } from './gen/social/mixi/application/const/v1/community_access_level_pb'
export {
  CommunityVisibility,
  CommunityVisibilitySchema,
} from './gen/social/mixi/application/const/v1/community_visibility_pb'
export type { CommunityVisibilityJson } from './gen/social/mixi/application/const/v1/community_visibility_pb'
