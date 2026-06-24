import { describe, expect, it } from 'vitest'
import type { Memo } from '../types/domain'
import type {
  AdminBoardInboxItem,
  OpportunityRecord,
  PartnerOpportunityBoardSummary,
  PartnerProfileSummary,
  PartnerRequestRecord,
} from '../types/productionContracts'
import {
  loadAdminSessionData,
  loadPartnerSessionData,
  toBoardSummaryMap,
} from './appSessionDataLoaders'

describe('app session data loaders', () => {
  it('loads partner session data and indexes board summaries by opportunity id', async () => {
    const memo = createMemo({ id: 7, title: '군청 ZEB 미팅' })
    const opportunity = createOpportunity({ id: 31, title: '군청 본인증 관제 제안' })
    const boardSummary = createBoardSummary({ opportunityId: 31, supportRequestCount: 2 })
    const profile = { partnerName: '그린씨앤씨', partnerType: '영업 파트너' } as PartnerProfileSummary
    const calls: string[] = []

    const data = await loadPartnerSessionData({
      async listMemos(token) {
        calls.push(`memos:${token}`)
        return [memo]
      },
      async getPartnerProfile(token) {
        calls.push(`profile:${token}`)
        return profile
      },
      async listPartnerOpportunities(token) {
        calls.push(`opportunities:${token}`)
        return [opportunity]
      },
      async listPartnerOpportunityBoardSummaries(token) {
        calls.push(`summaries:${token}`)
        return [boardSummary]
      },
    }, 'partner-token')

    expect(calls.sort()).toEqual([
      'memos:partner-token',
      'opportunities:partner-token',
      'profile:partner-token',
      'summaries:partner-token',
    ])
    expect(data.memos).toHaveLength(1)
    expect(data.memos[0].id).toBe(memo.id)
    expect(data.memos[0].title).toBe(memo.title)
    expect(data.memos[0].versions).toHaveLength(1)
    expect(data.memos[0]).not.toBe(memo)
    expect(data.profile).toBe(profile)
    expect(data.assignedOpportunities).toEqual([opportunity])
    expect(data.boardSummaryMap).toEqual({ 31: boardSummary })
    expect(data.selectedOpportunityId).toBe(31)
  })

  it('uses zero selected opportunity when the partner has no assigned opportunities', async () => {
    const data = await loadPartnerSessionData({
      async listMemos() {
        return []
      },
      async getPartnerProfile() {
        return { partnerName: '파트너', partnerType: '영업 파트너' } as PartnerProfileSummary
      },
      async listPartnerOpportunities() {
        return []
      },
      async listPartnerOpportunityBoardSummaries() {
        return []
      },
    }, 'partner-token')

    expect(data.boardSummaryMap).toEqual({})
    expect(data.selectedOpportunityId).toBe(0)
  })

  it('loads admin session data for the dashboard handoff', async () => {
    const request = { id: 3, title: '지원 가능 문의' } as PartnerRequestRecord
    const inboxItem = { boardItemId: 4, title: 'THEKIE 지원 요청' } as AdminBoardInboxItem
    const opportunity = createOpportunity({ id: 5, title: '조달청 예비인증 영업건' })

    const data = await loadAdminSessionData({
      async listPartnerRequests(token) {
        expect(token).toBe('admin-token')
        return [request]
      },
      async listAdminBoardInbox(token) {
        expect(token).toBe('admin-token')
        return [inboxItem]
      },
      async listOpportunities(token) {
        expect(token).toBe('admin-token')
        return [opportunity]
      },
    }, 'admin-token')

    expect(data.requests).toEqual([request])
    expect(data.inbox).toEqual([inboxItem])
    expect(data.opportunities).toEqual([opportunity])
  })

  it('keeps board summary indexing as a pure helper', () => {
    const first = createBoardSummary({ opportunityId: 1, supportRequestCount: 1 })
    const second = createBoardSummary({ opportunityId: 2, supportRequestCount: 0 })

    expect(toBoardSummaryMap([first, second])).toEqual({ 1: first, 2: second })
  })
})

function createMemo(input: Partial<Memo>): Memo {
  return {
    id: 1,
    title: '메모',
    body: '본문',
    originalBody: '본문',
    aiSummary: '요약',
    tags: ['고객소개'],
    status: '내 메모',
    shared: false,
    date: '2026-06-24',
    partner: '그린씨앤씨',
    partnerType: '영업 파트너',
    comments: [],
    attachments: [],
    changed: '방금 전',
    versions: [],
    ...input,
  }
}

function createOpportunity(input: Partial<OpportunityRecord>): OpportunityRecord {
  return {
    id: 1,
    title: '영업건',
    sourceMemoId: 1,
    localGovernment: '서울시',
    ownerDepartment: '시설과',
    contactPerson: '담당자',
    certificationType: '예비인증',
    budgetRange: '1억~3억',
    procurementChannel: '조달청',
    ministry: '국토부',
    bidStatus: '입찰 전',
    registeredAt: '2026-06-24',
    daysSinceRegistered: 1,
    projectStartDate: '2026-07-01',
    projectEndDate: '2026-12-31',
    expectedCloseDate: '2026-07-15',
    dealAmountKrw: 100000000,
    winProbability: 40,
    stage: '상담 예정',
    priority: '보통',
    assignedPartnerIds: [1],
    partnerName: '그린씨앤씨',
    partnerType: '영업 파트너',
    internalNote: '',
    createdBy: 1,
    createdAt: '2026-06-24',
    ...input,
  }
}

function createBoardSummary(input: Partial<PartnerOpportunityBoardSummary>): PartnerOpportunityBoardSummary {
  return {
    opportunityId: 1,
    latestTitle: '최근 메모',
    latestCreatedAt: '2026-06-24',
    totalCount: 1,
    supportRequestCount: 0,
    adminResponseCount: 0,
    unacknowledgedAdminResponseCount: 0,
    ...input,
  }
}
