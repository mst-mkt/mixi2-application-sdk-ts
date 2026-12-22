import type { Interceptor, Transport } from '@connectrpc/connect'
import { Code, ConnectError, createClient } from '@connectrpc/connect'
import type { UniversalClientFn } from '@connectrpc/connect/protocol'
import {
  createAsyncIterable,
  readAllBytes,
  validateReadWriteMaxBytes,
} from '@connectrpc/connect/protocol'
import {
  createTransport,
  grpcStatusOk,
  headerGrpcMessage,
  headerGrpcStatus,
} from '@connectrpc/connect/protocol-grpc'

import { DEFAULT_BASE_URL } from '../constants'
import { ApplicationService } from '../gen/social/mixi/application/service/application_api/v1/service_pb'
import type { ClientConfig as BaseClientConfig, Mixi2Client } from './index'

/** Cloudflare Workers 用 mixi2 Application API クライアントの作成設定 */
export type ClientConfig = Omit<BaseClientConfig, 'createTransport'>

const READ_WRITE_LIMITS = validateReadWriteMaxBytes(undefined, undefined, undefined)

const httpClient: UniversalClientFn = async (req) => {
  const bytes =
    req.body === undefined ? null : await readAllBytes(req.body, READ_WRITE_LIMITS.writeMaxBytes)
  const body = bytes === null ? null : new Uint8Array(bytes)
  const res = await fetch(req.url, {
    method: req.method,
    headers: req.header,
    body,
    signal: req.signal ?? null,
  })

  // ローカルでは Cloudflare のネットワーク (cf-ray) を通らず HTTP/1.1 で届くため、mixi2 Application API に 464 で拒否される
  if (res.status === 464 && !res.headers.has('cf-ray')) {
    throw new ConnectError(
      'mixi2 Application API rejected the request (HTTP 464). A local dev server sends requests over HTTP/1.1; deploy the Worker to call the API',
      Code.Unknown,
    )
  }

  const resBody = new Uint8Array(await res.arrayBuffer())
  const header = new Headers(res.headers)

  // Workers の fetch では trailer が届かず grpc-status が欠けるので補う
  // unary の成功応答には必ずメッセージがあるため、body が空ならエラーとみなす
  if (!header.has(headerGrpcStatus)) {
    if (resBody.byteLength > 0) {
      header.set(headerGrpcStatus, grpcStatusOk)
    } else {
      header.set(headerGrpcStatus, String(Code.Unknown))
      header.set(
        headerGrpcMessage,
        encodeURIComponent('error details are unavailable because HTTP trailers cannot be read'),
      )
    }
  }

  return {
    status: res.status,
    header,
    body: createAsyncIterable([resBody]),
    trailer: new Headers(),
  }
}

const createFetchGrpcTransport = (baseUrl: string, interceptors: Interceptor[]): Transport => {
  return createTransport({
    httpClient,
    baseUrl,
    interceptors,
    useBinaryFormat: true,
    acceptCompression: [],
    sendCompression: null,
    ...READ_WRITE_LIMITS,
  })
}

/**
 * Cloudflare Workers で動作する mixi2 Application API の型付きクライアントを作成する
 *
 * @param config - クライアント設定
 * @param config.baseUrl - API のベース URL (省略時は {@link DEFAULT_BASE_URL} を使用)
 * @param config.authenticator - `createAuthenticator` で作成した authenticator
 * @param config.interceptors - 必要に応じて追加の Interceptor を指定可能
 * @returns mixi2 Application API を呼び出すための型付きクライアント
 *
 * @example
 * ```ts
 * import { createAuthenticator } from '@mst-mkt/mixi2-application-sdk-ts'
 * import { createMixi2Client } from '@mst-mkt/mixi2-application-sdk-ts/cloudflare'
 *
 * const authenticator = createAuthenticator({
 *   clientId: 'your-client-id',
 *   clientSecret: 'your-client-secret',
 * })
 *
 * const client = createMixi2Client({ authenticator })
 * const { posts } = await client.getPosts({ postIdList: ['5efb4595-fe2d-4c52-b078-b85020385955'] })
 * ```
 */
export const createMixi2Client = (config: ClientConfig): Mixi2Client => {
  return createClient(
    ApplicationService,
    createFetchGrpcTransport(config.baseUrl ?? DEFAULT_BASE_URL, [
      config.authenticator.createInterceptor(),
      ...(config.interceptors ?? []),
    ]),
  )
}
