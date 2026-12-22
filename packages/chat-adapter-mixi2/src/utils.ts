type Timestamp = {
  readonly seconds: bigint
  readonly nanos: number
}

export const timestampToDate = (timestamp: Timestamp | undefined): Date => {
  if (timestamp === undefined) return new Date()
  return new Date(Number(timestamp.seconds) * 1000 + Math.floor(timestamp.nanos / 1_000_000))
}
