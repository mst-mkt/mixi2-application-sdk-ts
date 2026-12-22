import type { Attachment, FileUpload, PostableMarkdown, StreamChunk } from 'chat'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

import {
  countCodePoints,
  getAttachments,
  getFiles,
  sleep,
  streamChunkToText,
  timestampToDate,
  toBytes,
} from './utils'

const TEST_FILE = {
  data: new Uint8Array([1, 2, 3]),
  filename: 'test.png',
  mimeType: 'image/png',
} satisfies FileUpload

const TEST_ATTACHMENT = {
  type: 'image',
  url: 'https://example.com/test.png',
} satisfies Attachment

describe('timestampToDate', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('convert seconds and nanos', () => {
    const timestamp = { seconds: 1_700_000_000n, nanos: 123_000_000 }

    const date = timestampToDate(timestamp)

    expect(date).toEqual(new Date(1_700_000_000_123))
  })

  it('truncate sub millisecond', () => {
    const timestamp = { seconds: 1_700_000_000n, nanos: 123_999_999 }

    const date = timestampToDate(timestamp)

    expect(date).toEqual(new Date(1_700_000_000_123))
  })

  it('fallback to now without timestamp', () => {
    vi.useFakeTimers({ now: new Date(1_800_000_000_000) })

    const date = timestampToDate(undefined)

    expect(date).toEqual(new Date(1_800_000_000_000))
  })
})

describe('countCodePoints', () => {
  it('count surrogate pair as one', () => {
    const text = '🧶'

    const count = countCodePoints(text)

    expect(count).toBe(1)
  })

  it('count joined emoji by parts', () => {
    const text = '👨‍👩‍👧'

    const count = countCodePoints(text)

    expect(count).toBe(5)
  })
})

describe('getFiles', () => {
  it('return files', () => {
    const message = { markdown: 'test message', files: [TEST_FILE] } satisfies PostableMarkdown

    const files = getFiles(message)

    expect(files).toEqual([TEST_FILE])
  })

  it.each([
    ['plain text', 'test message'],
    ['message without files', { markdown: 'test message' }],
  ])('return empty for %s', (_, message) => {
    const files = getFiles(message)

    expect(files).toEqual([])
  })
})

describe('getAttachments', () => {
  it('return attachments', () => {
    const message = {
      markdown: 'test message',
      attachments: [TEST_ATTACHMENT],
    } satisfies PostableMarkdown

    const attachments = getAttachments(message)

    expect(attachments).toEqual([TEST_ATTACHMENT])
  })

  it.each([
    ['plain text', 'test message'],
    ['message without attachments', { markdown: 'test message' }],
  ])('return empty for %s', (_, message) => {
    const attachments = getAttachments(message)

    expect(attachments).toEqual([])
  })
})

describe('streamChunkToText', () => {
  it.each([
    ['plain text', 'test message', 'test message'],
    ['markdown text', { type: 'markdown_text', text: 'test message' }, 'test message'],
    [
      'task update',
      { type: 'task_update', id: 'test-task-id', title: 'test task', status: 'complete' },
      '',
    ],
  ] satisfies [string, string | StreamChunk, string][])(
    'take text from %s',
    (_, chunk, expected) => {
      const text = streamChunkToText(chunk)

      expect(text).toBe(expected)
    },
  )
})

describe('toBytes', () => {
  it.each([
    ['uint8 array', new Uint8Array([1, 2, 3])],
    ['array buffer', new Uint8Array([1, 2, 3]).buffer],
    ['blob', new Blob([new Uint8Array([1, 2, 3])])],
  ])('convert %s', async (_, data) => {
    const bytes = await toBytes(data)

    expect(bytes).toEqual(new Uint8Array([1, 2, 3]))
  })
})

describe('sleep', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('resolve after delay', async () => {
    vi.useFakeTimers()
    const resolved = vi.fn<() => void>()
    void sleep(1000).then(resolved)

    await vi.advanceTimersByTimeAsync(999)
    const resolvedBeforeDelay = resolved.mock.calls.length > 0
    await vi.advanceTimersByTimeAsync(1)

    expect(resolvedBeforeDelay).toBe(false)
    expect(resolved).toHaveBeenCalledOnce()
  })
})
