import { Code } from '@connectrpc/connect'
import { describe, expect, it, vi } from 'vite-plus/test'

import type { Authenticator } from '../auth/types'
import { DEFAULT_BASE_URL } from '../constants'
import { LanguageCode } from '../gen/social/mixi/application/const/v1/language_code_pb'
import {
  GetStampsRequestSchema,
  GetStampsResponseSchema,
} from '../gen/social/mixi/application/service/application_api/v1/service_pb'
import { createGrpcResponse, encodeGrpcMessage } from '../test/utils'
import { createMixi2Client } from './cloudflare'

const dummyAuthenticator: Authenticator = {
  getAccessToken: () => Promise.resolve('dummy'),
  createInterceptor: () => (next) => (req) => {
    req.header.set('authorization', 'Bearer dummy')
    return next(req)
  },
}

describe('createMixi2Client (cloudflare)', () => {
  it('request_parameters', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(createGrpcResponse(GetStampsResponseSchema, {})),
    )
    vi.stubGlobal('fetch', fetchMock)
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    await client.getStamps({ officialStampLanguage: LanguageCode.JP })

    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(input).toBe(
      `${DEFAULT_BASE_URL}/social.mixi.application.service.application_api.v1.ApplicationService/GetStamps`,
    )
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer dummy')
    expect(init?.body).toEqual(
      encodeGrpcMessage(GetStampsRequestSchema, { officialStampLanguage: LanguageCode.JP }),
    )
  })

  it('fills_missing_grpc_status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          createGrpcResponse(GetStampsResponseSchema, {
            officialStampSets: [{ name: 'stamp-set' }],
          }),
        ),
      ),
    )
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    const response = await client.getStamps({})

    expect(response.officialStampSets[0]?.name).toBe('stamp-set')
  })

  it('keeps_existing_grpc_status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(null, {
            status: 200,
            headers: {
              'content-type': 'application/grpc',
              'grpc-status': String(Code.Unauthenticated),
            },
          }),
        ),
      ),
    )
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    await expect(client.getStamps({})).rejects.toMatchObject({ code: Code.Unauthenticated })
  })

  it('explains_local_rejection', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 464 }))),
    )
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    await expect(client.getStamps({})).rejects.toThrow('deploy the Worker to call the API')
  })

  it('no_local_hint_via_cloudflare', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(new Response(null, { status: 464, headers: { 'cf-ray': 'ray' } })),
      ),
    )
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    await expect(client.getStamps({})).rejects.not.toThrow('local dev server')
  })

  it('treats_empty_response_as_error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(null, { status: 200, headers: { 'content-type': 'application/grpc' } }),
        ),
      ),
    )
    const client = createMixi2Client({ authenticator: dummyAuthenticator })

    await expect(client.getStamps({})).rejects.toMatchObject({
      code: Code.Unknown,
      rawMessage: 'error details are unavailable because HTTP trailers cannot be read',
    })
  })
})
