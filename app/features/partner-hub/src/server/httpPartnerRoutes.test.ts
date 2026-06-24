import { describe, expect, it } from 'vitest'
import { createProductionRuntime, loginAdmin, loginApprovedPartner } from './productionWorkflow'
import { handlePartnerRoute } from './httpPartnerRoutes'

function request(method: string, path: string, body?: unknown, token?: string) {
  return new Request(`https://partner.thekie.test${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function readJson(response: Response) {
  return response.json() as Promise<Record<string, unknown>>
}

function tokens(runtime: ReturnType<typeof createProductionRuntime>) {
  return {
    partner: loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!.id,
    admin: loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!.id,
  }
}

describe('HTTP partner routes', () => {
  it('returns the authenticated partner profile summary', async () => {
    const runtime = createProductionRuntime()
    const { partner } = tokens(runtime)

    const response = await handlePartnerRoute(runtime, request('GET', '/api/partner/profile', undefined, partner))
    const profile = await readJson(response!)

    expect(response?.status).toBe(200)
    expect(profile).toMatchObject({
      id: 1,
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })
    expect(JSON.stringify(profile)).not.toContain('password')
  })

  it('lets partners submit customer/support requests and admins review them', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)

    const submitted = await handlePartnerRoute(runtime, request('POST', '/api/partner/requests', {
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      body: '고객은 전기요금 절감과 설비별 사용량 확인에 관심이 있습니다.',
      customerName: 'OO공장',
    }, partner))
    const requests = await handlePartnerRoute(runtime, request('GET', '/api/admin/partner-requests', undefined, admin))

    expect(submitted?.status).toBe(201)
    expect(await readJson(submitted!)).toMatchObject({
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
    })
    expect((await requests!.json()) as Array<Record<string, unknown>>).toEqual([
      expect.objectContaining({ title: 'OO공장 EMS 상담 연결', customerName: 'OO공장' }),
    ])
    expect(runtime.emailOutbox.at(-1)?.template).toBe('partner.request_submitted')
  })

  it('lets admins list, create, approve, and reclassify partner accounts without leaking passwords', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)

    const denied = handlePartnerRoute(runtime, request('GET', '/api/admin/partners', undefined, partner))
    const created = await handlePartnerRoute(runtime, request('POST', '/api/admin/partners', {
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
    }, admin))
    const updated = await handlePartnerRoute(runtime, request('PATCH', '/api/admin/partners/2', {
      partnerType: '우수 파트너',
      status: 'approved',
    }, admin))
    const list = await handlePartnerRoute(runtime, request('GET', '/api/admin/partners', undefined, admin))

    await expect(denied).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(created?.status).toBe(201)
    expect(await readJson(created!)).toMatchObject({
      partnerName: '제로에너지컨설팅',
      status: 'pending',
    })
    const updatedBody = await readJson(updated!)
    expect(JSON.stringify(updatedBody)).not.toContain('password')
    expect(updatedBody).toMatchObject({
      id: 2,
      partnerType: '우수 파트너',
      status: 'approved',
    })
    const partners = await list!.json() as Array<Record<string, unknown>>
    expect(partners.map((item) => item.email)).toContain('pending@partner.co.kr')
    expect(JSON.stringify(partners)).not.toContain('thekie-partner')
  })

  it('lets admins reset partner passwords and queue reset email', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)

    const denied = handlePartnerRoute(runtime, request('POST', '/api/admin/partners/1/reset-password', {}, partner))
    const reset = await handlePartnerRoute(runtime, request('POST', '/api/admin/partners/1/reset-password', {}, admin))
    const body = await readJson(reset!)

    await expect(denied).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(reset?.status).toBe(200)
    expect(body.partner).toMatchObject({ id: 1, email: 'partner@greenc.co.kr' })
    expect(JSON.stringify(body.partner)).not.toContain('password')
    expect(String(body.temporaryPassword)).toMatch(/^thekie-/)
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      template: 'partner.password_reset',
      to: 'partner@greenc.co.kr',
      sendStatus: 'pending',
    })
  })

  it('returns null outside the partner route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handlePartnerRoute(runtime, request('GET', '/api/news'))).toBeNull()
  })
})
