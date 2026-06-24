import { describe, expect, it } from 'vitest'
import { createProductionRuntime, loginAdmin, loginApprovedPartner } from './productionWorkflow'
import {
  assertAdminApi,
  assertPartnerApi,
  binary,
  contentTypeForExtension,
  decodeBase64,
  errorStatus,
  json,
  requireSession,
  sessionResponse,
} from './httpApiSupport'

describe('HTTP API support utilities', () => {
  it('requires valid active partner sessions and returns client session fields', async () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const session = login.session
    expect(session).toBeDefined()

    const request = new Request('https://partner.thekie.test/api/memos', {
      headers: { authorization: `Bearer ${session?.id}` },
    })
    const resolved = requireSession(runtime, request)
    assertPartnerApi(resolved)

    expect(resolved.partnerId).toBe(session?.partnerId)
    expect(sessionResponse(runtime, resolved)).toMatchObject({
      token: session?.id,
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })
  })

  it('rejects missing and invalid sessions with auth errors', () => {
    const runtime = createProductionRuntime()

    expect(() => requireSession(runtime, new Request('https://partner.thekie.test/api/memos'))).toThrow('로그인이 필요합니다.')
    expect(() => requireSession(runtime, new Request('https://partner.thekie.test/api/memos', {
      headers: { authorization: 'Bearer missing-token' },
    }))).toThrow('유효하지 않은 세션입니다.')
    expect(errorStatus('유효하지 않은 세션입니다.')).toBe(401)
  })

  it('separates partner and admin assertions into explicit 403 failures', () => {
    const runtime = createProductionRuntime()
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session

    expect(() => assertAdminApi(partner!)).toThrow('관리자 세션이 필요합니다.')
    expect(() => assertPartnerApi(admin!)).toThrow('파트너 세션이 필요합니다.')
    expect(errorStatus('관리자 세션이 필요합니다.')).toBe(403)
  })

  it('creates JSON and binary responses with API-safe headers', async () => {
    const jsonResponse = json({ ok: true }, 201)
    const binaryResponse = binary(new Uint8Array([116, 101, 115, 116]), '검토.pdf', 'application/pdf')

    expect(jsonResponse.status).toBe(201)
    expect(jsonResponse.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(await jsonResponse.json()).toEqual({ ok: true })
    expect(binaryResponse.headers.get('content-type')).toBe('application/pdf')
    expect(binaryResponse.headers.get('content-disposition')).toContain(encodeURIComponent('검토.pdf'))
    expect(await binaryResponse.text()).toBe('test')
  })

  it('decodes base64 files and maps known office/image content types', () => {
    expect(Array.from(decodeBase64('dGVzdA=='))).toEqual([116, 101, 115, 116])
    expect(contentTypeForExtension('pdf')).toBe('application/pdf')
    expect(contentTypeForExtension('png')).toBe('image/png')
    expect(contentTypeForExtension('xlsx')).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    expect(contentTypeForExtension('unknown')).toBe('application/octet-stream')
    expect(() => decodeBase64('')).toThrow('파일 본문이 필요합니다.')
  })
})
