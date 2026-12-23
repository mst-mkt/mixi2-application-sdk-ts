import type { Authenticator, Mixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import type { FileUpload } from 'chat'
import { ChatError } from 'chat'

import { sleep, toBytes } from './utils'

const MEDIA_KINDS = {
  image: {
    uploadType: 1,
    maxSize: 15 * 1024 * 1024,
    expiryMs: 200_000,
  },
  video: {
    uploadType: 2,
    maxSize: 50 * 1024 * 1024,
    expiryMs: 600_000,
  },
} as const

const STATUS_COMPLETED = 3
const STATUS_FAILED = 4

const waitForProcessing = async (
  client: Mixi2Client,
  mediaId: string,
  expiresAt: number,
): Promise<void> => {
  for (let attempt = 0; Date.now() < expiresAt; attempt++) {
    const delayMs = Math.min(500 * 2 ** attempt, 4000)
    await sleep(delayMs)

    const { status } = await client.getPostMediaStatus({ mediaId })
    if (status === STATUS_COMPLETED) return
    if (status === STATUS_FAILED) throw new Error('mixi2 media processing failed')
  }

  throw new Error('mixi2 media processing timed out')
}

export const uploadMedia = async (
  client: Mixi2Client,
  authenticator: Authenticator,
  file: FileUpload,
): Promise<string> => {
  const { mimeType } = file
  const kind = mimeType?.split('/').at(0)
  const isMedia = kind === 'image' || kind === 'video'
  if (mimeType === undefined || !isMedia) {
    throw new ChatError(
      `mixi2 can only send image or video files: ${file.filename}`,
      'VALIDATION_ERROR',
    )
  }

  const { uploadType, maxSize, expiryMs } = MEDIA_KINDS[kind]
  const data = await toBytes(file.data)
  if (data.byteLength > maxSize) {
    throw new ChatError(
      `mixi2 cannot send ${kind}s larger than ${maxSize / 1024 / 1024} MB`,
      'VALIDATION_ERROR',
    )
  }

  const { mediaId, uploadUrl } = await client.initiatePostMediaUpload({
    contentType: mimeType,
    dataSize: BigInt(data.byteLength),
    mediaType: uploadType,
  })
  const expiresAt = Date.now() + expiryMs

  const accessToken = await authenticator.getAccessToken()
  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/octet-stream',
    },
    body: data,
  })
  if (!response.ok) {
    throw new Error(`mixi2 media upload failed with status ${response.status}`)
  }

  await waitForProcessing(client, mediaId, expiresAt)
  return mediaId
}
