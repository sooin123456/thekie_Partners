import { describe, expect, it } from 'vitest'
import {
  addMemoCommentForSession,
  createMemoForSession,
  createProductionRuntime,
  dispatchEmailOutbox,
  loginApprovedPartner,
  shareMemoForReview,
} from './productionWorkflow'

describe('email outbox dispatcher', () => {
  it('sends pending email items and records provider message ids', async () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, login.session!, 'OO공장 EMS 상담')
    shareMemoForReview(runtime, login.session!, memo.id)

    const sent = await dispatchEmailOutbox(runtime, {
      send: async (item) => ({
        ok: true,
        providerMessageId: `message-${item.id}`,
      }),
    })

    expect(sent).toEqual({ sent: 1, failed: 0 })
    expect(runtime.emailOutbox[0].sendStatus).toBe('sent')
    expect(runtime.emailOutbox[0].providerMessageId).toBe('message-1')
    expect(runtime.emailOutbox[0].attempts).toBe(1)
    expect(runtime.auditLogs.at(-1)?.action).toBe('email.sent')
  })

  it('keeps failed emails available for retry with error message', async () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, login.session!, 'OO공장 EMS 상담')
    shareMemoForReview(runtime, login.session!, memo.id)
    addMemoCommentForSession(runtime, runtime.adminSession, memo.id, '주소 자료를 추가로 부탁드립니다.')

    const result = await dispatchEmailOutbox(runtime, {
      send: async (item) => item.template === 'memo.comment'
        ? { ok: false, errorMessage: 'provider timeout' }
        : { ok: true, providerMessageId: `message-${item.id}` },
    })

    expect(result).toEqual({ sent: 1, failed: 1 })
    expect(runtime.emailOutbox.find((item) => item.template === 'memo.comment')?.sendStatus).toBe('failed')
    expect(runtime.emailOutbox.find((item) => item.template === 'memo.comment')?.lastError).toBe('provider timeout')
  })
})
