import { describe, expect, it } from 'vitest'
import type { OpportunityRecord } from '../types/productionContracts'
import { boardItemTypeLabel, comparePartnerOpportunities, formatKrw, isOpportunityDueSoon } from './partnerOpportunityBoardUtils'

describe('partner opportunity board utils', () => {
  it('formats opportunity money into partner-readable Korean units', () => {
    expect(formatKrw(0)).toBe('금액 미정')
    expect(formatKrw(42_000_000)).toBe('4,200만원')
    expect(formatKrw(420_000_000)).toBe('4.2억')
    expect(formatKrw(500_000_000)).toBe('5억')
  })

  it('labels board item types for the partner timeline', () => {
    expect(boardItemTypeLabel('sales_memo')).toBe('메모')
    expect(boardItemTypeLabel('support_request')).toBe('지원 요청')
    expect(boardItemTypeLabel('admin_response')).toBe('THEKIE 답변')
  })

  it('detects due-soon opportunities from an explicit reference date', () => {
    expect(isOpportunityDueSoon(opportunity({ expectedCloseDate: '2026-07-05' }), new Date('2026-06-24T00:00:00+09:00'))).toBe(true)
    expect(isOpportunityDueSoon(opportunity({ expectedCloseDate: '2026-08-20' }), new Date('2026-06-24T00:00:00+09:00'))).toBe(false)
    expect(isOpportunityDueSoon(opportunity({ expectedCloseDate: '' }), new Date('2026-06-24T00:00:00+09:00'))).toBe(false)
  })

  it('sorts due-soon first, then lower registered days, then higher probability', () => {
    const dueSoon = opportunity({ id: 1, expectedCloseDate: '2026-07-05', daysSinceRegistered: 9, winProbability: 10 })
    const newlyRegistered = opportunity({ id: 2, expectedCloseDate: '2026-08-20', daysSinceRegistered: 1, winProbability: 30 })
    const olderHighProbability = opportunity({ id: 3, expectedCloseDate: '2026-08-20', daysSinceRegistered: 5, winProbability: 90 })

    const sorted = [olderHighProbability, newlyRegistered, dueSoon].sort((left, right) => comparePartnerOpportunities(left, right, new Date('2026-06-24T00:00:00+09:00')))

    expect(sorted.map((item) => item.id)).toEqual([1, 2, 3])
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
