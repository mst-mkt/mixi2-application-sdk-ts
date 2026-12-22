import type { Media } from '@mst-mkt/mixi2-application-sdk-ts'
import type { AdapterPostableMessage, Attachment } from 'chat'

type Timestamp = {
  readonly seconds: bigint
  readonly nanos: number
}

export const timestampToDate = (timestamp: Timestamp | undefined): Date => {
  if (timestamp === undefined) return new Date()
  return new Date(Number(timestamp.seconds) * 1000 + Math.floor(timestamp.nanos / 1_000_000))
}

export const hasFiles = (message: AdapterPostableMessage): boolean => {
  if (typeof message === 'string') return false

  const files = 'files' in message ? (message.files ?? []) : []
  const attachments = 'attachments' in message ? (message.attachments ?? []) : []

  return files.length > 0 || attachments.length > 0
}

export const countCodePoints = (text: string): number => {
  return Array.from(text).length
}

export const mediaToAttachments = (media: Media): Attachment[] => {
  const { content } = media

  if (content.case === 'image') {
    return [
      {
        type: 'image',
        url: content.value.largeImageUrl,
        mimeType: content.value.largeImageMimeType,
        width: content.value.largeImageWidth,
        height: content.value.largeImageHeight,
      },
    ]
  }

  if (content.case === 'video') {
    return [
      {
        type: 'video',
        url: content.value.videoUrl,
        mimeType: content.value.videoMimeType,
        width: content.value.videoWidth,
        height: content.value.videoHeight,
      },
    ]
  }

  return []
}
