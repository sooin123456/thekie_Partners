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
  createAdminLogoutStatePatch,
  createAdminSessionStatePatch,
  createInvalidSessionStatePatch,
  createPartnerLogoutStatePatch,
  createPartnerSessionStatePatch,
} from './appSessionStateAdapters'

describe('app session state adapters', () => {
  it('maps partner session data into the state slice used after login and session restore', () => {
    const memo = { id: 1, title: '메모함', body: '영업 내용' } as Memo
    const profile = { partnerName: '그린컨설팅' } as PartnerProfileSummary
    const opportunity = { id: 7, title: '공공청사 본인증' } as OpportunityRecord
    const summary = { opportunityId: 7, supportRequestCount: 1 } as PartnerOpportunityBoardSummary
    const patch = createPartnerSessionStatePatch({
      memos: [memo],
      profile,
      assignedOpportunities: [opportunity],
      boardSummaryMap: { 7: summary },
      selectedOpportunityId: 7,
    })

    expect(patch).toEqual({
      memoList: [memo],
      partnerProfile: profile,
      partnerOpportunities: [opportunity],
      partnerBoardSummaries: { 7: summary },
      selectedOpportunityId: 7,
      opportunityBoardItems: [],
    })
  })

  it('maps admin session data into the state slice used after admin login and session restore', () => {
    const request = { id: 1, title: '지원 가능 문의' } as PartnerRequestRecord
    const inboxItem = { boardItemId: 2, title: '답변 필요' } as AdminBoardInboxItem
    const opportunity = { id: 3, title: '지자체 예비인증' } as OpportunityRecord

    expect(createAdminSessionStatePatch({
      requests: [request],
      inbox: [inboxItem],
      opportunities: [opportunity],
    })).toEqual({
      partnerRequests: [request],
      adminBoardInbox: [inboxItem],
      opportunities: [opportunity],
    })
  })

  it('creates the partner logout state patch used before returning to login', () => {
    expect(createPartnerLogoutStatePatch()).toEqual({
      partnerToken: '',
      partnerName: '승인 파트너',
      partnerProfile: null,
      partnerOpportunities: [],
      partnerBoardSummaries: {},
      selectedOpportunityId: 0,
      opportunityBoardItems: [],
      mode: 'login',
    })
  })

  it('returns admins to the partner app only when a partner session remains', () => {
    expect(createAdminLogoutStatePatch({ hasPartnerSession: true })).toEqual({
      adminToken: '',
      adminName: 'THEKIE 운영팀',
      mode: 'partner',
    })
    expect(createAdminLogoutStatePatch({ hasPartnerSession: false })).toEqual({
      adminToken: '',
      adminName: 'THEKIE 운영팀',
      mode: 'login',
    })
  })

  it('clears both tokens and display names when a stored session is invalid', () => {
    expect(createInvalidSessionStatePatch()).toEqual({
      partnerToken: '',
      adminToken: '',
      partnerName: '승인 파트너',
      adminName: 'THEKIE 운영팀',
      mode: 'login',
    })
  })
})
