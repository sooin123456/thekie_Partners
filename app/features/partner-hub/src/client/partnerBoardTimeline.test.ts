import { describe, expect, it } from 'vitest'
import type { BoardItemRecord } from '../types/productionContracts'
import { findUnacknowledgedAdminResponses } from './partnerBoardTimeline'

describe('partner board timeline', () => {
  it('returns only partner-visible admin responses that have not been acknowledged', () => {
    const unacknowledged = boardItem({ id: 11, type: 'admin_response', title: 'THEKIE 답변', visibility: 'partner_visible' })
    const acknowledged = boardItem({ id: 12, type: 'admin_response', title: 'THEKIE 답변', visibility: 'partner_visible' })
    const internal = boardItem({ id: 13, type: 'admin_response', title: '내부 답변', visibility: 'admin_internal' })
    const ack = boardItem({
      id: 14,
      type: 'status_change',
      title: 'THEKIE 답변 확인',
      parentBoardItemId: acknowledged.id,
      visibility: 'partner_visible',
    })

    expect(findUnacknowledgedAdminResponses([ack, internal, acknowledged, unacknowledged])).toEqual([unacknowledged])
  })
})

function boardItem(input: Partial<BoardItemRecord>): BoardItemRecord {
  return {
    id: 1,
    opportunityId: 1,
    partnerId: 1,
    partnerName: '그린컨설팅',
    type: 'sales_memo',
    visibility: 'partner_visible',
    title: '영업 메모',
    body: '내용',
    chips: [],
    createdBy: 1,
    createdByRole: 'partner',
    createdAt: '2026-06-23T09:00:00.000Z',
    updatedAt: '2026-06-23T09:00:00.000Z',
    ...input,
  }
}
