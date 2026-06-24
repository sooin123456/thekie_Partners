import { describe, expect, it } from 'vitest'
import { createProductionRuntime } from './productionWorkflow'
import { handleAuthRoute } from './httpAuthRoutes'

async function request(method: string, path: string, body?: unknown, token?: string) {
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

describe('HTTP auth routes', () => {
  it('handles approved partner login', async () => {
    const runtime = createProductionRuntime()

    const response = await handleAuthRoute(runtime, await request('POST', '/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const body = await readJson(response!)

    expect(response?.status).toBe(200)
    expect(String(body.token)).toMatch(/^partner-session-1-/)
    expect(body).toMatchObject({
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })
  })

  it('handles active admin login', async () => {
    const runtime = createProductionRuntime()

    const response = await handleAuthRoute(runtime, await request('POST', '/api/admin/auth/login', {
      email: 'admin@thekie.co.kr',
      password: 'thekie-admin',
    }))
    const body = await readJson(response!)

    expect(response?.status).toBe(200)
    expect(String(body.token)).toMatch(/^admin-session-999-/)
    expect(body).toMatchObject({
      role: 'admin',
      adminName: 'THEKIE 운영팀',
    })
  })

  it('validates stored sessions through the shared endpoint', async () => {
    const runtime = createProductionRuntime()
    const login = await handleAuthRoute(runtime, await request('POST', '/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const issuedToken = String((await readJson(login!)).token)

    const response = await handleAuthRoute(runtime, await request('GET', '/api/auth/session', undefined, issuedToken))
    const body = await readJson(response!)

    expect(response?.status).toBe(200)
    expect(body).toMatchObject({
      token: issuedToken,
      role: 'partner',
      partnerName: '그린컨설팅',
    })
  })

  it('returns null for non-auth routes so the main API router can continue', async () => {
    const runtime = createProductionRuntime()

    const response = await handleAuthRoute(runtime, await request('GET', '/api/memos'))

    expect(response).toBeNull()
  })
})
