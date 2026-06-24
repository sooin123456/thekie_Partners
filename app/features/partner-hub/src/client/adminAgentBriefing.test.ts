import { describe, expect, it } from 'vitest'
import type { AdminBoardInboxItem } from '../types/productionContracts'
import type { AdminPartnerPerformanceReport } from './adminPartnerPerformance'
import { buildAdminAgentDailyBriefing } from './adminAgentBriefing'

describe('admin agent daily briefing', () => {
  it('prioritizes escalated board work before partner and performance actions', () => {
    const briefing = buildAdminAgentDailyBriefing(
      [
        inboxItem({ boardItemId: 1, title: '고액 자료 요청', status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 70 }),
      ],
      [
        partnerReport({ partnerId: 10, partnerName: '그린컨설팅', score: 88, actionLabel: '우수 후보 검토', recommendedType: '우수 파트너' }),
      ],
      1,
      '2026-06-23',
    )

    expect(briefing.title).toBe('오늘의 에이전트 브리핑')
    expect(briefing.summary).toBe('긴급 대응 1건 · 파트너 후보 1건 · 실적 공유 1건')
    expect(briefing.actions.map((action) => action.label)).toEqual(['즉시 답변 초안 작성', '우수 후보 검토', '실적 공유 검토'])
    expect(briefing.actions[0]).toMatchObject({
      tone: 'danger',
      source: '보드 대응',
      detail: '고액 자료 요청 · 회신 지연 · 수주 영향 높음 · 미답변',
    })
  })

  it('returns a calm briefing when there is no agent work', () => {
    const briefing = buildAdminAgentDailyBriefing([], [], 0, '2026-06-23')

    expect(briefing.summary).toBe('긴급 대응 0건 · 파트너 후보 0건 · 실적 공유 0건')
    expect(briefing.actions).toEqual([
      {
        label: '신규 요청 대기',
        source: '운영 상태',
        detail: '현재 즉시 처리할 에이전트 업무가 없습니다.',
        tone: 'muted',
      },
    ])
  })
})

function inboxItem(input: Partial<AdminBoardInboxItem>): AdminBoardInboxItem {
  return {
    boardItemId: input.boardItemId ?? 1,
    opportunityId: input.opportunityId ?? 1,
    opportunityTitle: input.opportunityTitle ?? 'OO공장 전기요금 절감 문의',
    partnerId: input.partnerId ?? 1,
    partnerName: input.partnerName ?? '그린컨설팅',
    partnerType: input.partnerType ?? '영업 파트너',
    title: input.title ?? '지원 요청',
    body: input.body ?? '본문',
    requestType: input.requestType ?? '자료 요청',
    supportStatus: input.supportStatus ?? '접수',
    status: input.status ?? '미답변',
    responseCount: input.responseCount ?? 0,
    acknowledged: input.acknowledged ?? false,
    createdAt: input.createdAt ?? '2026-06-20T00:00:00.000Z',
    requestedDueDate: input.requestedDueDate,
    expectedCloseDate: input.expectedCloseDate ?? '2026-07-05',
    dealAmountKrw: input.dealAmountKrw ?? 0,
    winProbability: input.winProbability ?? 0,
    priority: input.priority ?? '보통',
    bidStatus: input.bidStatus ?? '입찰 전',
    localGovernment: input.localGovernment ?? '성남시',
    ownerDepartment: input.ownerDepartment ?? '시설관리과',
  }
}

function partnerReport(input: Partial<AdminPartnerPerformanceReport>): AdminPartnerPerformanceReport {
  return {
    partnerId: input.partnerId ?? 1,
    partnerName: input.partnerName ?? '파트너',
    currentType: input.currentType ?? '영업 파트너',
    recommendedType: input.recommendedType ?? '영업 파트너',
    score: input.score ?? 20,
    actionLabel: input.actionLabel ?? '첫 영업건 배정',
    summary: input.summary ?? '영업건 0건 · 실적공유 0건 · 지원요청 0건 · 0원 · 평균확률 0%',
    reasons: input.reasons ?? ['활동 데이터 부족'],
    tone: input.tone ?? 'warning',
  }
}
