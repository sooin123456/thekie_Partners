import { describe, expect, it } from 'vitest'
import { buildAdminResponseActionPack, buildAdminResponseDraft } from './adminResponseDrafts'

describe('admin response drafts', () => {
  it('builds a materials request draft with the support request title', () => {
    expect(buildAdminResponseDraft({ title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청' })).toContain('고객 설명용 EMS 자료 요청 건 확인했습니다.')
    expect(buildAdminResponseDraft({ title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청' })).toContain('최근 12개월 고지서')
  })

  it('builds a quote direction draft and falls back for whole-opportunity responses', () => {
    expect(buildAdminResponseDraft({ title: '견적 방향 요청', requestType: '견적 방향' })).toContain('조달 방식과 마감 일정')
    expect(buildAdminResponseDraft()).toContain('요청 내용 확인했습니다.')
  })

  it('includes opportunity context so admins do not lose sales details while responding', () => {
    const draft = buildAdminResponseDraft(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청', requestedDueDate: '2026-06-25' },
      {
        localGovernment: '성남시',
        ownerDepartment: '시설관리과',
        procurementChannel: '조달청',
        bidStatus: '입찰 전',
        expectedCloseDate: '2026-07-05',
        dealAmountKrw: 420_000_000,
        winProbability: 62,
        budgetRange: '3억~5억',
        ministry: '국토부',
        certificationType: '본인증',
      },
    )

    expect(draft).toContain('성남시 · 시설관리과')
    expect(draft).toContain('조달청 · 입찰 전 · 국토부')
    expect(draft).toContain('본인증 · 예산 3억~5억')
    expect(draft).toContain('마감 2026-07-05 · 회신 2026-06-25')
    expect(draft).toContain('4.2억 · 수주확률 62%')
  })

  it('includes the recommended agent goal and checklist in the draft body', () => {
    const draft = buildAdminResponseDraft(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청', requestedDueDate: '2026-06-25' },
      {
        localGovernment: '성남시',
        ownerDepartment: '시설관리과',
        procurementChannel: '조달청',
        bidStatus: '입찰 전',
        expectedCloseDate: '2026-07-05',
        dealAmountKrw: 420_000_000,
        winProbability: 62,
        budgetRange: '3억~5억',
        ministry: '국토부',
        certificationType: '본인증',
      },
    )

    expect(draft).toContain('[에이전트 기준]')
    expect(draft).toContain('자료/세일즈 지원 에이전트')
    expect(draft).toContain('고객에게 바로 전달 가능한 설명 자료')
    expect(draft).toContain('확인 필요: 고객 설명 자료, 최근 12개월 고지서, 분전반/주요 설비 사진')
  })

  it('builds an admin response action pack with reply, status, note, and quality patch', () => {
    const pack = buildAdminResponseActionPack(
      { title: '계량기 설치 가능성 검토', requestType: '기술 검토', requestedDueDate: '2026-06-25', supportStatus: '접수' },
      opportunity(),
      '계량기 설치 현황을 먼저 확인하겠습니다.',
    )

    expect(pack.agentName).toBe('기술 검토 에이전트')
    expect(pack.primaryActionLabel).toBe('답변 초안 작성')
    expect(pack.replyDraft).toContain('계량기 설치 가능성 검토 건 확인했습니다.')
    expect(pack.recommendedStatus).toBe('답변중')
    expect(pack.statusActionLabel).toBe('답변중으로 전환')
    expect(pack.internalNote).toContain('[기술 검토 에이전트]')
    expect(pack.qualityPatch).toContain('부하/설비 목록')
    expect(pack.qualityPatch).toContain('도면 또는 단선결선도')
    expect(pack.checklist).toEqual(['계량기 설치 현황', '부하/설비 목록', '도면 또는 단선결선도'])
  })
})

function opportunity() {
  return {
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    procurementChannel: '조달청' as const,
    bidStatus: '입찰 전' as const,
    expectedCloseDate: '2026-07-05',
    dealAmountKrw: 420_000_000,
    winProbability: 62,
    budgetRange: '3억~5억',
    ministry: '국토부' as const,
    certificationType: '본인증' as const,
  }
}
