import { describe, expect, it } from 'vitest'
import type { AdminPartnerAccount, BoardItemRecord, OpportunityRecord } from '../types/productionContracts'
import { buildAdminPartnerPerformanceReports } from './adminPartnerPerformance'

describe('admin partner performance agent', () => {
  it('recommends an excellent partner candidate from high value progress sharing', () => {
    const reports = buildAdminPartnerPerformanceReports(
      [
        partner({ id: 1, partnerName: '그린컨설팅', partnerType: '영업 파트너' }),
        partner({ id: 2, partnerName: '에너지브릿지', partnerType: '전략적 파트너' }),
      ],
      [
        opportunity({ id: 10, assignedPartnerIds: [1], partnerName: '그린컨설팅', dealAmountKrw: 420_000_000, winProbability: 70 }),
        opportunity({ id: 20, assignedPartnerIds: [2], partnerName: '에너지브릿지', dealAmountKrw: 80_000_000, winProbability: 25 }),
      ],
      [
        boardItem({ id: 100, opportunityId: 10, type: 'progress_result', resultStatus: '견적제출', amountKrw: 420_000_000, winProbability: 70 }),
        boardItem({ id: 101, opportunityId: 10, type: 'support_request' }),
        boardItem({ id: 102, opportunityId: 20, type: 'support_request' }),
      ],
    )

    expect(reports[0]).toMatchObject({
      partnerName: '그린컨설팅',
      recommendedType: '우수 파트너',
      score: 88,
      actionLabel: '우수 후보 검토',
      summary: '영업건 1건 · 실적공유 1건 · 지원요청 1건 · 4.2억 · 평균확률 70%',
      tone: 'info',
    })
    expect(reports[0].reasons).toEqual(expect.arrayContaining(['고액 영업건 공유', '수주확률 높음', '실적 공유 있음']))
  })

  it('marks inactive approved partners as activation targets', () => {
    const reports = buildAdminPartnerPerformanceReports(
      [partner({ id: 3, partnerName: '제로로드', partnerType: '영업 파트너' })],
      [],
      [],
    )

    expect(reports[0]).toMatchObject({
      partnerName: '제로로드',
      recommendedType: '영업 파트너',
      score: 20,
      actionLabel: '첫 영업건 배정',
      summary: '영업건 0건 · 실적공유 0건 · 지원요청 0건 · 0원 · 평균확률 0%',
      tone: 'warning',
    })
    expect(reports[0].reasons).toContain('활동 데이터 부족')
  })
})

function partner(input: Partial<AdminPartnerAccount>): AdminPartnerAccount {
  return {
    id: input.id ?? 1,
    partnerName: input.partnerName ?? '파트너',
    email: input.email ?? 'partner@example.com',
    partnerType: input.partnerType ?? '영업 파트너',
    status: input.status ?? 'approved',
  }
}

function opportunity(input: Partial<OpportunityRecord>): OpportunityRecord {
  return {
    id: input.id ?? 1,
    sourceMemoId: input.sourceMemoId ?? 1,
    title: input.title ?? '영업건',
    partnerName: input.partnerName ?? '파트너',
    partnerType: input.partnerType ?? '영업 파트너',
    assignedPartnerIds: input.assignedPartnerIds ?? [],
    localGovernment: input.localGovernment ?? '성남시',
    ownerDepartment: input.ownerDepartment ?? '시설관리과',
    contactPerson: input.contactPerson ?? '김현장',
    certificationType: input.certificationType ?? '해당없음',
    budgetRange: input.budgetRange ?? '3억~5억',
    procurementChannel: input.procurementChannel ?? '조달청',
    ministry: input.ministry ?? '지자체',
    bidStatus: input.bidStatus ?? '입찰 전',
    registeredAt: input.registeredAt ?? '2026-06-18',
    projectStartDate: input.projectStartDate ?? '2026-07-10',
    projectEndDate: input.projectEndDate ?? '2026-11-30',
    expectedCloseDate: input.expectedCloseDate ?? '2026-07-05',
    dealAmountKrw: input.dealAmountKrw ?? 0,
    winProbability: input.winProbability ?? 0,
    stage: input.stage ?? '상담 예정',
    priority: input.priority ?? '보통',
    internalNote: input.internalNote ?? '',
    createdBy: input.createdBy ?? 1,
    createdAt: input.createdAt ?? '2026-06-20T00:00:00.000Z',
    daysSinceRegistered: input.daysSinceRegistered ?? 0,
  }
}

function boardItem(input: Partial<BoardItemRecord>): BoardItemRecord {
  return {
    id: input.id ?? 1,
    opportunityId: input.opportunityId ?? 1,
    type: input.type ?? 'progress_result',
    visibility: input.visibility ?? 'partner_visible',
    title: input.title ?? '진행 결과',
    body: input.body ?? '본문',
    chips: input.chips ?? [],
    resultStatus: input.resultStatus,
    amountKrw: input.amountKrw,
    expectedCloseDate: input.expectedCloseDate,
    winProbability: input.winProbability,
    parentBoardItemId: input.parentBoardItemId,
    createdBy: input.createdBy ?? 1,
    createdByRole: input.createdByRole ?? 'partner',
    createdAt: input.createdAt ?? '2026-06-20T00:00:00.000Z',
    updatedAt: input.updatedAt ?? '2026-06-20T00:00:00.000Z',
  }
}
