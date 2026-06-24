import { describe, expect, it } from 'vitest'
import type { OpportunityRecord } from './productionTypes'
import {
  applyProgressResultToOpportunity,
  createUpdatedOpportunity,
} from './productionOpportunityUpdateUtils'

describe('production opportunity update utils', () => {
  it('merges admin edits while preserving existing fields when inputs are blank or missing', () => {
    const current = opportunityRecord()

    expect(createUpdatedOpportunity(current, {
      stage: '제안 진행',
      priority: '높음',
      localGovernment: '  ',
      ownerDepartment: '시설관리과',
      contactPerson: '',
      certificationType: '예비인증',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 후',
      registeredAt: '2026-06-20',
      dealAmountKrw: 123456789.9,
      winProbability: 72.8,
      internalNote: '  관리자 확인 완료  ',
    })).toMatchObject({
      stage: '제안 진행',
      priority: '높음',
      localGovernment: current.localGovernment,
      ownerDepartment: '시설관리과',
      contactPerson: current.contactPerson,
      certificationType: '예비인증',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 후',
      registeredAt: '2026-06-20',
      daysSinceRegistered: 3,
      dealAmountKrw: 123456789,
      winProbability: 72,
      internalNote: '관리자 확인 완료',
    })
  })

  it('clamps negative money and overflowing probability edits', () => {
    expect(createUpdatedOpportunity(opportunityRecord(), {
      dealAmountKrw: -1000,
      winProbability: 130,
    })).toMatchObject({
      dealAmountKrw: 0,
      winProbability: 100,
    })
  })

  it('applies partner progress results while preserving omitted commercial fields', () => {
    const current = opportunityRecord()

    expect(applyProgressResultToOpportunity(current, {
      resultStatus: '견적제출',
      amountKrw: 123456789.9,
      expectedCloseDate: ' 2026-07-20 ',
      winProbability: 72.8,
    })).toMatchObject({
      stage: '견적 준비',
      dealAmountKrw: 123456789,
      expectedCloseDate: '2026-07-20',
      winProbability: 72,
    })

    expect(applyProgressResultToOpportunity(current, {
      resultStatus: '실패',
    })).toMatchObject({
      stage: '실패',
      dealAmountKrw: current.dealAmountKrw,
      expectedCloseDate: current.expectedCloseDate,
      winProbability: current.winProbability,
    })
  })
})

function opportunityRecord(): OpportunityRecord {
  return {
    id: 5,
    sourceMemoId: 2,
    assignedPartnerIds: [1],
    partnerName: '그린컨설팅',
    partnerType: '영업 파트너',
    title: '성남시 공공청사 본인증',
    stage: '상담 예정',
    priority: '보통',
    localGovernment: '성남시',
    ownerDepartment: '회계과',
    contactPerson: '김담당',
    certificationType: '본인증',
    budgetRange: '3억~5억',
    procurementChannel: '수의/직접',
    ministry: '지자체',
    bidStatus: '입찰 전',
    registeredAt: '2026-06-23',
    daysSinceRegistered: 0,
    projectStartDate: '미정',
    projectEndDate: '미정',
    expectedCloseDate: '미정',
    dealAmountKrw: 200000000,
    winProbability: 40,
    internalNote: '기존 노트',
    createdBy: 999,
    createdAt: '방금',
  }
}
