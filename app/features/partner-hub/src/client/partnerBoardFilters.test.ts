import { describe, expect, it } from 'vitest'
import type { BoardItemRecord } from '../types/productionContracts'
import { filterPartnerBoardItems } from './partnerBoardFilters'

describe('partner board filters', () => {
  it('shows only unacknowledged admin responses for the answer-needed filter', () => {
    const boardItems = [
      boardItem({ id: 1, type: 'admin_response', title: '확인 필요 답변' }),
      boardItem({ id: 2, type: 'admin_response', title: '이미 확인한 답변' }),
      boardItem({ id: 3, type: 'support_request', title: '지원 요청' }),
    ]

    expect(filterPartnerBoardItems(boardItems, '답변 확인', [1]).map((item) => item.id)).toEqual([1])
  })

  it('keeps support requests and admin responses together for support conversations', () => {
    const boardItems = [
      boardItem({ id: 1, type: 'sales_memo' }),
      boardItem({ id: 2, type: 'support_request' }),
      boardItem({ id: 3, type: 'admin_response' }),
      boardItem({ id: 4, type: 'progress_result' }),
    ]

    expect(filterPartnerBoardItems(boardItems, '지원 요청').map((item) => item.id)).toEqual([2, 3])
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
    body: '현장 담당자와 통화했습니다.',
    chips: [],
    createdBy: 1,
    createdByRole: 'partner',
    createdAt: '2026-06-23T09:00:00.000Z',
    updatedAt: '2026-06-23T09:00:00.000Z',
    ...input,
  }
}
