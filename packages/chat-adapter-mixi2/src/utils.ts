import type { Media } from '@mst-mkt/mixi2-application-sdk-ts'
import type { AdapterPostableMessage, Attachment, FileUpload, StreamChunk } from 'chat'

type Timestamp = {
  readonly seconds: bigint
  readonly nanos: number
}

export const timestampToDate = (timestamp: Timestamp | undefined): Date => {
  if (timestamp === undefined) return new Date()
  return new Date(Number(timestamp.seconds) * 1000 + Math.floor(timestamp.nanos / 1_000_000))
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

export const getFiles = (message: AdapterPostableMessage): FileUpload[] => {
  if (typeof message === 'string' || !('files' in message)) return []
  return message.files ?? []
}

export const getAttachments = (message: AdapterPostableMessage): Attachment[] => {
  if (typeof message === 'string' || !('attachments' in message)) return []
  return message.attachments ?? []
}

export const streamChunkToText = (chunk: string | StreamChunk): string => {
  if (typeof chunk === 'string') return chunk
  if (chunk.type === 'markdown_text') return chunk.text
  return ''
}

export const countCodePoints = (text: string): number => {
  return Array.from(text).length
}

export const toBytes = async (data: FileUpload['data']): Promise<Uint8Array<ArrayBuffer>> => {
  const buffer = data instanceof Blob ? await data.arrayBuffer() : data
  return new Uint8Array(buffer)
}

export const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
