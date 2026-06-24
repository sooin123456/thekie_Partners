import { describe, expect, it } from 'vitest'
import type { OpportunityRecord, PartnerOpportunityBoardSummary } from '../server/productionWorkflow'
import { filterPartnerOpportunities } from './partnerOpportunityFilters'

describe('partner opportunity filters', () => {
  it('filters opportunities that need answer acknowledgement', () => {
    const opportunities = [
      opportunity({ id: 1, title: '확인 필요 영업건' }),
      opportunity({ id: 2, title: '일반 영업건' }),
    ]
    const summaries: Record<number, PartnerOpportunityBoardSummary> = {
      1: summary({ opportunityId: 1, unacknowledgedAdminResponseCount: 1 }),
      2: summary({ opportunityId: 2, unacknowledgedAdminResponseCount: 0 }),
    }

    expect(filterPartnerOpportunities(opportunities, summaries, '답변 확인').map((item) => item.id)).toEqual([1])
  })
})

function opportunity(input: Partial<OpportunityRecord>): OpportunityRecord {
  return {
    id: 1,
    sourceMemoId: 1,
    assignedPartnerIds: [1],
    partnerName: '그린컨설팅',
    partnerType: '영업 파트너',
    title: 'OO공장 전기요금 절감 문의',
    stage: '상담 예정',
    priority: '보통',
    createdBy: 1,
    createdAt: '2026-06-23T09:00:00.000Z',
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    contactPerson: '김현장 주무관',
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

function summary(input: Partial<PartnerOpportunityBoardSummary>): PartnerOpportunityBoardSummary {
  return {
    opportunityId: 1,
    totalCount: 1,
    supportRequestCount: 1,
    adminResponseCount: 1,
    unacknowledgedAdminResponseCount: 0,
    latestTitle: 'THEKIE 답변',
    latestCreatedAt: '2026-06-23T09:00:00.000Z',
    ...input,
  }
}
