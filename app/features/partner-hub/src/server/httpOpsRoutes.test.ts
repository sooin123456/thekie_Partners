import { describe, expect, it } from 'vitest'
import {
  createMemoForSession,
  createProductionRuntime,
  loginAdmin,
  loginApprovedPartner,
  shareMemoForReview,
} from './productionWorkflow'
import { handleOpsRoute } from './httpOpsRoutes'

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

function tokens(runtime: ReturnType<typeof createProductionRuntime>) {
  const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!
  return { partner, admin }
}

function createSharedMemo(runtime: ReturnType<typeof createProductionRuntime>, partner: ReturnType<typeof tokens>['partner']) {
  const memo = createMemoForSession(runtime, partner, '고객이 ZEB 검토를 원합니다.')
  shareMemoForReview(runtime, partner, memo.id)
  return memo
}

describe('HTTP ops routes', () => {
  it('lists audit logs only for admins', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)
    createSharedMemo(runtime, partner)

    const denied = handleOpsRoute(runtime, request('GET', '/api/admin/audit-logs', undefined, partner.id))
    const response = await handleOpsRoute(runtime, request('GET', '/api/admin/audit-logs?limit=5', undefined, admin.id))
    const logs = await response!.json() as Array<Record<string, unknown>>

    await expect(denied).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(response?.status).toBe(200)
    expect(logs.some((item) => item.action === 'memo.shared')).toBe(true)
    expect(logs.some((item) => item.action === 'memo.created')).toBe(true)
  })

  it('returns runtime doctor reports only for admins and supports injected reports', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)

    const denied = handleOpsRoute(runtime, request('GET', '/api/admin/runtime-doctor', undefined, partner.id))
    const response = await handleOpsRoute(runtime, request('GET', '/api/admin/runtime-doctor', undefined, admin.id), {
      runtimeDoctor: () => ({
        ok: false,
        mode: 'production',
        checks: [{ name: 'Email provider', ok: false, detail: 'RESEND_API_KEY missing' }],
      }),
    })
    const report = await response!.json() as Record<string, unknown>

    await expect(denied).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(response?.status).toBe(200)
    expect(report).toMatchObject({
      ok: false,
      mode: 'production',
    })
  })

  it('lists and dispatches email outbox only for admins', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)
    createSharedMemo(runtime, partner)

    const deniedList = handleOpsRoute(runtime, request('GET', '/api/admin/email-outbox', undefined, partner.id))
    const list = await handleOpsRoute(runtime, request('GET', '/api/admin/email-outbox?limit=5', undefined, admin.id))
    const outbox = await list!.json() as Array<Record<string, unknown>>
    const dispatch = await handleOpsRoute(runtime, request('POST', '/api/admin/email-outbox/dispatch', {}, admin.id), {
      emailSender: {
        send: async (item) => ({ ok: true, providerMessageId: `provider-${item.id}` }),
      },
    })
    const summary = await dispatch!.json() as Record<string, unknown>

    await expect(deniedList).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(list?.status).toBe(200)
    expect(outbox[0]).toMatchObject({ template: 'memo.shared', sendStatus: 'pending' })
    expect(dispatch?.status).toBe(200)
    expect(summary).toMatchObject({ sent: 1, failed: 0 })
    expect(runtime.emailOutbox[0].sendStatus).toBe('sent')
  })

  it('returns null outside the ops route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handleOpsRoute(runtime, request('GET', '/api/news'))).toBeNull()
  })
})
