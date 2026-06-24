import { describe, expect, it } from 'vitest'
import type { BoardItemRecord, OpportunityRecord } from './productionTypes'
import { createPartnerOpportunityBoardSummary } from './productionBoardSummaryUtils'

describe('production board summary utils', () => {
  it('summarizes visible board work and excludes acknowledged admin responses from unread count', () => {
    const opportunity = { id: 31 } as OpportunityRecord
    const adminResponse = boardItem({
      id: 7,
      type: 'admin_response',
      title: 'THEKIE 답변',
      createdAt: '오전 10:00',
    })
    const supportRequest = boardItem({
      id: 6,
      type: 'support_request',
      title: '견적 방향 지원 요청',
      createdAt: '오전 9:30',
    })
    const acknowledgement = boardItem({
      id: 8,
      type: 'status_change',
      title: 'THEKIE 답변 확인',
      createdAt: '오전 10:10',
      parentBoardItemId: adminResponse.id,
    })
    const secondAdminResponse = boardItem({
      id: 9,
      type: 'admin_response',
      title: '추가 답변',
      createdAt: '오전 10:30',
    })

    expect(createPartnerOpportunityBoardSummary(opportunity, [
      secondAdminResponse,
      acknowledgement,
      adminResponse,
      supportRequest,
    ])).toEqual({
      opportunityId: 31,
      totalCount: 4,
      supportRequestCount: 1,
      adminResponseCount: 2,
      unacknowledgedAdminResponseCount: 1,
      latestTitle: '추가 답변',
      latestCreatedAt: '오전 10:30',
    })
  })

  it('returns empty latest fields when there are no board items', () => {
    expect(createPartnerOpportunityBoardSummary({ id: 11 } as OpportunityRecord, [])).toMatchObject({
      opportunityId: 11,
      totalCount: 0,
      latestTitle: '',
      latestCreatedAt: '',
    })
  })
})

function boardItem(input: Partial<BoardItemRecord> & Pick<BoardItemRecord, 'id' | 'type' | 'title' | 'createdAt'>): BoardItemRecord {
  return {
    opportunityId: 31,
    visibility: 'partner_visible',
    body: '내용',
    chips: [],
    createdBy: 1,
    createdByRole: 'partner',
    updatedAt: input.createdAt,
    ...input,
  }
}
