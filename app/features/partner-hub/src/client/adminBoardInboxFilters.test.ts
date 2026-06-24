import { describe, expect, it } from 'vitest'
import type { AdminBoardInboxItem } from '../types/productionContracts'
import { buildAdminBoardInboxWorkSignals, countAdminBoardInboxOpenWork, filterAdminBoardInboxEscalations, filterAdminBoardInboxItems, sortAdminBoardInboxItems } from './adminBoardInboxFilters'

describe('admin board inbox filters', () => {
  it('filters by status and searches partner, opportunity, and request context', () => {
    const items = [
      inboxItem({ status: '미답변', title: '현장 자료 요청', partnerName: '알파 영업', opportunityTitle: 'OO시청 본인증', requestedDueDate: '2026-06-25' }),
      inboxItem({ status: '확인대기', title: '견적 답변 확인', partnerName: '베타 파트너', opportunityTitle: '국방부 RTU' }),
    ]

    expect(filterAdminBoardInboxItems(items, '미답변', '시청')).toEqual([items[0]])
    expect(filterAdminBoardInboxItems(items, '전체', '베타')).toEqual([items[1]])
    expect(filterAdminBoardInboxItems(items, '전체', '2026-06-25')).toEqual([items[0]])
  })

  it('sorts the work queue by unanswered requests, priority, and requested due date before project deadline', () => {
    const items = [
      inboxItem({ boardItemId: 1, status: '확인완료', priority: '높음', expectedCloseDate: '2026-07-01' }),
      inboxItem({ boardItemId: 2, status: '미답변', priority: '보통', requestedDueDate: '2026-06-24', expectedCloseDate: '2026-06-28' }),
      inboxItem({ boardItemId: 3, status: '미답변', priority: '높음', requestedDueDate: '2026-06-30', expectedCloseDate: '2026-07-10' }),
      inboxItem({ boardItemId: 4, status: '미답변', priority: '높음', requestedDueDate: '2026-06-25', expectedCloseDate: '2026-07-20' }),
    ]

    expect(sortAdminBoardInboxItems(items, '대응필요순').map((item) => item.boardItemId)).toEqual([4, 3, 2, 1])
    expect(sortAdminBoardInboxItems(items, '마감 임박순').map((item) => item.boardItemId)).toEqual([2, 4, 3, 1])
  })

  it('prioritizes higher business impact when response status and priority are tied', () => {
    const items = [
      inboxItem({ boardItemId: 1, status: '미답변', priority: '높음', dealAmountKrw: 80_000_000, winProbability: 25, bidStatus: '입찰 후', requestedDueDate: '2026-06-24' }),
      inboxItem({ boardItemId: 2, status: '미답변', priority: '높음', dealAmountKrw: 420_000_000, winProbability: 62, bidStatus: '입찰 전', requestedDueDate: '2026-06-24' }),
    ]

    expect(sortAdminBoardInboxItems(items, '대응필요순').map((item) => item.boardItemId)).toEqual([2, 1])
  })

  it('filters by reply due date urgency with a fixed work date', () => {
    const items = [
      inboxItem({ boardItemId: 1, requestedDueDate: '2026-06-22' }),
      inboxItem({ boardItemId: 2, requestedDueDate: '2026-06-23' }),
      inboxItem({ boardItemId: 3, requestedDueDate: '2026-06-24' }),
      inboxItem({ boardItemId: 4, requestedDueDate: undefined }),
    ]

    expect(filterAdminBoardInboxItems(items, '전체', '', '회신지연', '2026-06-23').map((item) => item.boardItemId)).toEqual([1])
    expect(filterAdminBoardInboxItems(items, '전체', '', '오늘회신', '2026-06-23').map((item) => item.boardItemId)).toEqual([2])
    expect(filterAdminBoardInboxItems(items, '전체', '', '회신미정', '2026-06-23').map((item) => item.boardItemId)).toEqual([4])
  })

  it('explains why an inbox item should be handled first', () => {
    const signals = buildAdminBoardInboxWorkSignals(
      inboxItem({
        status: '미답변',
        priority: '높음',
        requestedDueDate: '2026-06-22',
        bidStatus: '입찰 전',
      }),
      '2026-06-23',
    )

    expect(signals.map((signal) => signal.label)).toEqual(['회신 지연', '답변 필요', '높은 우선순위', '입찰 전', '1.2억 · 40%'])
    expect(signals[0].tone).toBe('danger')
  })

  it('shows business impact signals for large, likely opportunities', () => {
    const signals = buildAdminBoardInboxWorkSignals(
      inboxItem({
        status: '미답변',
        dealAmountKrw: 420_000_000,
        winProbability: 62,
        bidStatus: '입찰 전',
      }),
      '2026-06-23',
    )

    expect(signals.map((signal) => signal.label)).toContain('수주 영향 높음')
    expect(signals.map((signal) => signal.label)).toContain('4.2억 · 62%')
  })

  it('filters escalation items by overdue, due today, or high-impact unanswered work', () => {
    const items = [
      inboxItem({ boardItemId: 1, status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 80_000_000, winProbability: 30 }),
      inboxItem({ boardItemId: 2, status: '미답변', requestedDueDate: '2026-06-23', dealAmountKrw: 80_000_000, winProbability: 30 }),
      inboxItem({ boardItemId: 3, status: '미답변', requestedDueDate: '2026-06-30', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 4, status: '확인대기', requestedDueDate: '2026-06-30', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 5, status: '확인완료', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
    ]

    expect(filterAdminBoardInboxEscalations(items, '2026-06-23').map((item) => item.boardItemId)).toEqual([1, 2, 3])
  })

  it('counts open admin board work excluding confirmed items', () => {
    const items = [
      inboxItem({ status: '미답변' }),
      inboxItem({ status: '확인대기' }),
      inboxItem({ status: '보류' }),
      inboxItem({ status: '확인완료' }),
    ]

    expect(countAdminBoardInboxOpenWork(items)).toBe(3)
  })
})

function inboxItem(input: Partial<AdminBoardInboxItem>): AdminBoardInboxItem {
  return {
    boardItemId: 1,
    opportunityId: 1,
    opportunityTitle: 'OO공장 전기요금 절감 문의',
    partnerId: 1,
    partnerName: '더키 파트너',
    partnerType: '영업 파트너',
    title: '자료 요청',
    body: '고객 설명 자료가 필요합니다.',
    requestType: '자료 요청',
    supportStatus: '접수',
    status: '미답변',
    responseCount: 0,
    acknowledged: false,
    createdAt: '2026-06-23T09:00:00.000Z',
    expectedCloseDate: '2026-06-30',
    dealAmountKrw: 120_000_000,
    winProbability: 40,
    priority: '보통',
    bidStatus: '입찰 전',
    localGovernment: '서울시',
    ownerDepartment: '환경과',
    ...input,
  }
}
