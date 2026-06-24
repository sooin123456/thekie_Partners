import { describe, expect, it } from 'vitest'
import type { Memo } from '../types/domain'
import type { PartnerAccount, RuntimeSession } from './productionTypes'
import { createOpportunityFromMemoDraft } from './productionOpportunityCreateUtils'

describe('production opportunity create utils', () => {
  it('creates an opportunity draft from a shared memo with explicit inputs and inferred procurement hints', () => {
    const memo = memoRecord({
      originalBody: '지자체 성남시\n본인증 조달청 국토부 입찰 전 예산 논의',
    })
    const partner = partnerAccount()
    const session = adminSession()

    expect(createOpportunityFromMemoDraft({
      id: 12,
      memo,
      partner,
      session,
      input: {
        priority: '높음',
        ownerDepartment: '시설관리과',
        contactPerson: '김담당',
        budgetRange: '3억~5억',
        registeredAt: '2026-06-20',
        projectStartDate: '2026-07-01',
        projectEndDate: '2026-12-31',
        expectedCloseDate: '2026-08-15',
        dealAmountKrw: 123456789.9,
        winProbability: 65.7,
        internalNote: '  공동 제안 후보  ',
      },
    })).toMatchObject({
      id: 12,
      sourceMemoId: 7,
      assignedPartnerIds: [3],
      partnerName: '제로에너지컨설팅',
      partnerType: '전략적 파트너',
      title: '성남시 공공청사 본인증',
      stage: '상담 예정',
      priority: '높음',
      localGovernment: '성남시',
      ownerDepartment: '시설관리과',
      contactPerson: '김담당',
      certificationType: '본인증',
      budgetRange: '3억~5억',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 전',
      registeredAt: '2026-06-20',
      daysSinceRegistered: 3,
      projectStartDate: '2026-07-01',
      projectEndDate: '2026-12-31',
      expectedCloseDate: '2026-08-15',
      dealAmountKrw: 123456789,
      winProbability: 65,
      internalNote: '공동 제안 후보',
      createdBy: 999,
      createdAt: '방금',
    })
  })

  it('uses safe defaults when memo owner and optional fields are missing', () => {
    expect(createOpportunityFromMemoDraft({
      id: 1,
      memo: memoRecord({ originalBody: '에너지 절감 상담' }),
      session: adminSession(),
      input: {},
    })).toMatchObject({
      assignedPartnerIds: [],
      localGovernment: '확인 필요',
      ownerDepartment: '확인 필요',
      contactPerson: '확인 필요',
      budgetRange: '예산 확인 필요',
      projectStartDate: '미정',
      projectEndDate: '미정',
      expectedCloseDate: '미정',
      dealAmountKrw: 0,
      winProbability: 0,
      internalNote: '',
    })
  })
})

function memoRecord(input: Partial<Memo>): Memo {
  return {
    id: 7,
    title: '성남시 공공청사 본인증',
    body: '본문',
    originalBody: '본문',
    aiSummary: '요약',
    tags: [],
    date: '방금',
    partner: '제로에너지컨설팅',
    partnerType: '전략적 파트너',
    status: '접수됨',
    shared: true,
    changed: '방금',
    comments: [],
    attachments: [],
    versions: [],
    ...input,
  }
}

function partnerAccount(): PartnerAccount {
  return {
    id: 3,
    partnerName: '제로에너지컨설팅',
    email: 'partner@example.com',
    password: 'secret',
    status: 'approved',
    partnerType: '전략적 파트너',
  }
}

function adminSession(): RuntimeSession {
  return {
    id: 'admin-session',
    role: 'admin',
    accountId: 999,
    email: 'admin@thekie.co.kr',
  }
}
