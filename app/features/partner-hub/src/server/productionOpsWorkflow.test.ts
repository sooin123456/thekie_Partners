import { describe, expect, it } from 'vitest'
import {
  createMemoForSession,
  createProductionRuntime,
  loginAdmin,
  loginApprovedPartner,
  shareMemoForReview,
} from './productionWorkflow'
import { listAuditLogsForAdmin, listEmailOutboxForAdmin } from './productionOpsWorkflow'

describe('production ops workflow', () => {
  it('lists recent audit logs and email outbox for admins only', () => {
    const runtime = createProductionRuntime()
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!
    const memo = createMemoForSession(runtime, partner, '운영 로그 검증용 메모')
    shareMemoForReview(runtime, partner, memo.id)

    expect(() => listAuditLogsForAdmin(runtime, partner)).toThrow('관리자 세션이 필요합니다.')
    expect(() => listEmailOutboxForAdmin(runtime, partner)).toThrow('관리자 세션이 필요합니다.')
    expect(listAuditLogsForAdmin(runtime, admin, 1)).toHaveLength(1)
    expect(listEmailOutboxForAdmin(runtime, admin, 1)).toEqual([
      expect.objectContaining({ template: 'memo.shared', sendStatus: 'pending' }),
    ])
  })
})
