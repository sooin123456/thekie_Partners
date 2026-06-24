import type { AppMode, Memo } from '../types/domain'
import type {
  AdminBoardInboxItem,
  BoardItemRecord,
  OpportunityRecord,
  PartnerOpportunityBoardSummary,
  PartnerProfileSummary,
  PartnerRequestRecord,
} from '../types/productionContracts'

type PartnerSessionStateData = {
  memos: Memo[]
  profile: PartnerProfileSummary
  assignedOpportunities: OpportunityRecord[]
  boardSummaryMap: Record<number, PartnerOpportunityBoardSummary>
  selectedOpportunityId: number
}

type AdminSessionStateData = {
  requests: PartnerRequestRecord[]
  inbox: AdminBoardInboxItem[]
  opportunities: OpportunityRecord[]
}

export function createPartnerSessionStatePatch(data: PartnerSessionStateData): {
  memoList: Memo[]
  partnerProfile: PartnerProfileSummary
  partnerOpportunities: OpportunityRecord[]
  partnerBoardSummaries: Record<number, PartnerOpportunityBoardSummary>
  selectedOpportunityId: number
  opportunityBoardItems: BoardItemRecord[]
} {
  return {
    memoList: data.memos,
    partnerProfile: data.profile,
    partnerOpportunities: data.assignedOpportunities,
    partnerBoardSummaries: data.boardSummaryMap,
    selectedOpportunityId: data.selectedOpportunityId,
    opportunityBoardItems: [],
  }
}

export function createAdminSessionStatePatch(data: AdminSessionStateData): {
  partnerRequests: PartnerRequestRecord[]
  adminBoardInbox: AdminBoardInboxItem[]
  opportunities: OpportunityRecord[]
} {
  return {
    partnerRequests: data.requests,
    adminBoardInbox: data.inbox,
    opportunities: data.opportunities,
  }
}

export function createPartnerLogoutStatePatch(): {
  partnerToken: string
  partnerName: string
  partnerProfile: null
  partnerOpportunities: OpportunityRecord[]
  partnerBoardSummaries: Record<number, PartnerOpportunityBoardSummary>
  selectedOpportunityId: number
  opportunityBoardItems: BoardItemRecord[]
  mode: AppMode
} {
  return {
    partnerToken: '',
    partnerName: '승인 파트너',
    partnerProfile: null,
    partnerOpportunities: [],
    partnerBoardSummaries: {},
    selectedOpportunityId: 0,
    opportunityBoardItems: [],
    mode: 'login',
  }
}

export function createAdminLogoutStatePatch(input: { hasPartnerSession: boolean }): {
  adminToken: string
  adminName: string
  mode: AppMode
} {
  return {
    adminToken: '',
    adminName: 'THEKIE 운영팀',
    mode: input.hasPartnerSession ? 'partner' : 'login',
  }
}

export function createInvalidSessionStatePatch(): {
  partnerToken: string
  adminToken: string
  partnerName: string
  adminName: string
  mode: AppMode
} {
  return {
    partnerToken: '',
    adminToken: '',
    partnerName: '승인 파트너',
    adminName: 'THEKIE 운영팀',
    mode: 'login',
  }
}
