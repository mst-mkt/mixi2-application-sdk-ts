import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

import { countCodePoints, timestampToDate } from './utils'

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
