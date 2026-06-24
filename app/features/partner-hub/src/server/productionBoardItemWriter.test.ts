import { describe, expect, it } from 'vitest'
import type { ProductionRuntime, RuntimeSession } from './productionTypes'
import { appendBoardItem } from './productionBoardItemWriter'

describe('production board item writer', () => {
  it('appends board items with runtime ids, actor metadata, timestamps, and audit logs', () => {
    const runtime = {
      boardItems: [{ id: 3 }],
      auditLogs: [],
    } as ProductionRuntime
    const session = {
      id: 'partner-session-1',
      role: 'partner',
      accountId: 7,
      email: 'partner@example.com',
      partnerId: 7,
    } satisfies RuntimeSession

    const boardItem = appendBoardItem(runtime, session, {
      opportunityId: 31,
      partnerId: 7,
      partnerName: '그린컨설팅',
      type: 'sales_memo',
      visibility: 'partner_visible',
      title: '현장 미팅 메모',
      body: '담당자가 예산 일정을 확인 중입니다.',
      chips: ['예산', '담당자'],
    })

    expect(boardItem).toMatchObject({
      id: 4,
      createdBy: 7,
      createdByRole: 'partner',
      createdAt: '방금',
      updatedAt: '방금',
    })
    expect(runtime.boardItems.at(-1)).toBe(boardItem)
    expect(runtime.auditLogs).toEqual([
      {
        actorId: 7,
        action: 'board_item.created',
        targetType: 'board_item',
        targetId: 4,
        metadata: { opportunityId: 31, type: 'sales_memo', visibility: 'partner_visible' },
      },
    ])
  })
})
