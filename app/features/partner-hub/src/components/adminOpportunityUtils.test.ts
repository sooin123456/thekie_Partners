import { describe, expect, it } from 'vitest'
import type { BoardItemRecord, OpportunityRecord } from '../types/productionContracts'
import { compareAdminOpportunities, emptyOpportunityBoardSummary, summarizeOpportunityBoard } from './adminOpportunityUtils'

describe('admin opportunity utils', () => {
  it('summarizes board work into unanswered support, answered support, progress, and latest title', () => {
    const support = boardItem({ id: 1, type: 'support_request', title: '자료 요청', supportStatus: '접수' })
    const answeredSupport = boardItem({ id: 2, type: 'support_request', title: '기술 검토', supportStatus: '답변완료' })
    const adminResponse = boardItem({ id: 3, type: 'admin_response', title: 'THEKIE 답변', parentBoardItemId: 1 })
    const progress = boardItem({ id: 4, type: 'progress_result', title: '진행 결과' })

    expect(summarizeOpportunityBoard([support, answeredSupport, adminResponse, progress])).toEqual({
      totalCount: 4,
      supportCount: 2,
      openSupportCount: 0,
      doneSupportCount: 2,
      progressResultCount: 1,
      latestTitle: '자료 요청',
    })
  })

  it('returns an empty board summary for opportunities without timeline items', () => {
    expect(emptyOpportunityBoardSummary()).toEqual({
      totalCount: 0,
      supportCount: 0,
      openSupportCount: 0,
      doneSupportCount: 0,
      progressResultCount: 0,
      latestTitle: '',
    })
  })

  it('sorts admin opportunities by response need, deadline, registration speed, and deal amount', () => {
    const needResponse = opportunity({ id: 1, title: '미답변 건', expectedCloseDate: '2026-08-01', daysSinceRegistered: 5, dealAmountKrw: 100_000_000 })
    const dueSoon = opportunity({ id: 2, title: '마감 임박', expectedCloseDate: '2026-07-01', daysSinceRegistered: 8, dealAmountKrw: 200_000_000 })
    const largest = opportunity({ id: 3, title: '고액 건', expectedCloseDate: '2026-09-01', daysSinceRegistered: 1, dealAmountKrw: 900_000_000 })
    const summaries = {
      1: { ...emptyOpportunityBoardSummary(), openSupportCount: 1 },
      2: emptyOpportunityBoardSummary(),
      3: emptyOpportunityBoardSummary(),
    }

    expect([largest, dueSoon, needResponse].sort((left, right) => compareAdminOpportunities(left, right, summaries, '대응필요순', new Date('2026-06-24T00:00:00+09:00'))).map((item) => item.id)).toEqual([1, 2, 3])
    expect([largest, dueSoon, needResponse].sort((left, right) => compareAdminOpportunities(left, right, summaries, '마감순')).map((item) => item.id)).toEqual([2, 1, 3])
    expect([needResponse, dueSoon, largest].sort((left, right) => compareAdminOpportunities(left, right, summaries, '금액순')).map((item) => item.id)).toEqual([3, 2, 1])
  })
})

function boardItem(input: Partial<BoardItemRecord>): BoardItemRecord {
  return {
    id: 1,
    opportunityId: 1,
    type: 'support_request',
    title: '요청',
    body: '본문',
    createdAt: '방금',
    createdBy: 1,
    createdByRole: 'partner',
    chips: [],
    visibility: 'partner_visible',
    updatedAt: '방금',
    ...input,
  }
}

function opportunity(input: Partial<OpportunityRecord>): OpportunityRecord {
  return {
    id: 1,
    sourceMemoId: 1,
    assignedPartnerIds: [1],
    partnerName: '그린컨설팅',
    partnerType: '영업 파트너',
    title: 'OO공장 영업건',
    stage: '상담 예정',
    priority: '보통',
    createdBy: 1,
    createdAt: '2026-06-23T09:00:00.000Z',
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    contactPerson: '김담당',
    certificationType: '해당없음',
    budgetRange: '3억~5억',
    procurementChannel: '조달청',
    ministry: '지자체',
    bidStatus: '입찰 전',
    registeredAt: '2026-06-23',
    daysSinceRegistered: 0,
    projectStartDate: '2026-07-10',
    projectEndDate: '2026-11-30',
    expectedCloseDate: '2026-07-05',
    dealAmountKrw: 420_000_000,
    winProbability: 62,
    internalNote: '',
    ...input,
  }
}
