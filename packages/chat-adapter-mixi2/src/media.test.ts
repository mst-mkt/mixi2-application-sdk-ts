import type { Mixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import { createAuthenticator, createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts'
import type { FileUpload } from 'chat'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { uploadMedia } from './media'

type MediaStatusResponse = Awaited<ReturnType<Mixi2Client['getPostMediaStatus']>>

const UPLOAD_TYPE_IMAGE = 1
const UPLOAD_TYPE_VIDEO = 2
const STATUS_PROCESSING = 2
const STATUS_COMPLETED = 3
const STATUS_FAILED = 4

const TEST_FILE = {
  data: new Uint8Array([1, 2, 3]),
  filename: 'test.png',
  mimeType: 'image/png',
} satisfies FileUpload

const createStatusResponse = (status: MediaStatusResponse['status']): MediaStatusResponse => ({
  $typeName: 'social.mixi.application.service.application_api.v1.GetPostMediaStatusResponse',
  status,
})

const setup = () => {
  const authenticator = createAuthenticator({
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
  })
  vi.spyOn(authenticator, 'getAccessToken').mockResolvedValue('test-access-token')

  const client = createMixi2Client({ authenticator })
  const initiatePostMediaUpload = vi.spyOn(client, 'initiatePostMediaUpload').mockResolvedValue({
    $typeName: 'social.mixi.application.service.application_api.v1.InitiatePostMediaUploadResponse',
    mediaId: 'test-media-id',
    uploadUrl: 'https://example.com/test-upload',
  })
  const getPostMediaStatus = vi
    .spyOn(client, 'getPostMediaStatus')
    .mockResolvedValue(createStatusResponse(STATUS_COMPLETED))
  const fetchSpy = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(null, { status: 200 }))

  const upload = async (file: FileUpload = TEST_FILE) => {
    const [result] = await Promise.allSettled([
      uploadMedia(client, authenticator, file),
      vi.runAllTimersAsync(),
    ])
    return result
  }

  return { fetchSpy, getPostMediaStatus, initiatePostMediaUpload, upload }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('uploadMedia', () => {
  it('upload image', async () => {
    const { fetchSpy, initiatePostMediaUpload, upload } = setup()

    const result = await upload()

    expect(result).toEqual({ status: 'fulfilled', value: 'test-media-id' })
    expect(initiatePostMediaUpload).toHaveBeenCalledExactlyOnceWith({
      contentType: 'image/png',
      dataSize: 3n,
      mediaType: UPLOAD_TYPE_IMAGE,
    })
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith('https://example.com/test-upload', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-access-token',
        'Content-Type': 'application/octet-stream',
      },
      body: new Uint8Array([1, 2, 3]),
    })
  })

  it('upload video', async () => {
    const { initiatePostMediaUpload, upload } = setup()
    const file = { ...TEST_FILE, filename: 'test.mp4', mimeType: 'video/mp4' } satisfies FileUpload

    await upload(file)

    expect(initiatePostMediaUpload).toHaveBeenCalledWith(
      expect.objectContaining({ mediaType: UPLOAD_TYPE_VIDEO }),
    )
  })

  it('wait until processing completes', async () => {
    const { getPostMediaStatus, upload } = setup()
    getPostMediaStatus
      .mockResolvedValueOnce(createStatusResponse(STATUS_PROCESSING))
      .mockResolvedValueOnce(createStatusResponse(STATUS_PROCESSING))

    const result = await upload()

    expect(result).toEqual({ status: 'fulfilled', value: 'test-media-id' })
    expect(getPostMediaStatus).toHaveBeenCalledTimes(3)
  })

  it.each([
    ['non media file', { ...TEST_FILE, filename: 'test.pdf', mimeType: 'application/pdf' }],
    ['file without mime type', { data: TEST_FILE.data, filename: 'test.png' }],
    ['oversized image', { ...TEST_FILE, data: new Uint8Array(15 * 1024 * 1024 + 1) }],
  ])('reject %s', async (_, file) => {
    const { initiatePostMediaUpload, upload } = setup()

    const result = await upload(file)

    expect(result).toMatchObject({ status: 'rejected', reason: { code: 'VALIDATION_ERROR' } })
    expect(initiatePostMediaUpload).not.toHaveBeenCalled()
  })

  it('fail on upload error', async () => {
    const { fetchSpy, getPostMediaStatus, upload } = setup()
    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 500 }))

    const result = await upload()

    expect(result).toMatchObject({
      status: 'rejected',
      reason: { message: 'mixi2 media upload failed with status 500' },
    })
    expect(getPostMediaStatus).not.toHaveBeenCalled()
  })

  it('fail on processing failure', async () => {
    const { getPostMediaStatus, upload } = setup()
    getPostMediaStatus.mockResolvedValueOnce(createStatusResponse(STATUS_FAILED))

    const result = await upload()

    expect(result).toMatchObject({
      status: 'rejected',
      reason: { message: 'mixi2 media processing failed' },
    })
  })

  it('count expiry from upload start', async () => {
    const { fetchSpy, getPostMediaStatus, upload } = setup()
    fetchSpy.mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200_000))
      return new Response(null, { status: 200 })
    })

    const result = await upload()

    expect(result).toMatchObject({
      status: 'rejected',
      reason: { message: 'mixi2 media processing timed out' },
    })
    expect(getPostMediaStatus).not.toHaveBeenCalled()
  })

  it('time out', async () => {
    const { getPostMediaStatus, upload } = setup()
    getPostMediaStatus.mockResolvedValue(createStatusResponse(STATUS_PROCESSING))

    const result = await upload()

    expect(result).toMatchObject({
      status: 'rejected',
      reason: { message: 'mixi2 media processing timed out' },
    })
  })
})
