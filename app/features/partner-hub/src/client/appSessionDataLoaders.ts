import { cloneMemo } from '../lib/memoUtils'
import type { Memo } from '../types/domain'
import type {
  AdminBoardInboxItem,
  OpportunityRecord,
  PartnerOpportunityBoardSummary,
  PartnerProfileSummary,
  PartnerRequestRecord,
} from '../types/productionContracts'

type PartnerSessionApi = {
  listMemos(token: string): Promise<Memo[]>
  getPartnerProfile(token: string): Promise<PartnerProfileSummary>
  listPartnerOpportunities(token: string): Promise<OpportunityRecord[]>
  listPartnerOpportunityBoardSummaries(token: string): Promise<PartnerOpportunityBoardSummary[]>
}

type AdminSessionApi = {
  listPartnerRequests(token: string): Promise<PartnerRequestRecord[]>
  listAdminBoardInbox(token: string): Promise<AdminBoardInboxItem[]>
  listOpportunities(token: string): Promise<OpportunityRecord[]>
}

export async function loadPartnerSessionData(api: PartnerSessionApi, token: string) {
  const [memos, profile, assignedOpportunities, boardSummaries] = await Promise.all([
    api.listMemos(token),
    api.getPartnerProfile(token),
    api.listPartnerOpportunities(token),
    api.listPartnerOpportunityBoardSummaries(token),
  ])

  return {
    memos: memos.map(cloneMemo),
    profile,
    assignedOpportunities,
    boardSummaries,
    boardSummaryMap: toBoardSummaryMap(boardSummaries),
    selectedOpportunityId: assignedOpportunities[0]?.id ?? 0,
  }
}

export async function loadAdminSessionData(api: AdminSessionApi, token: string) {
  const [requests, inbox, opportunities] = await Promise.all([
    api.listPartnerRequests(token),
    api.listAdminBoardInbox(token),
    api.listOpportunities(token),
  ])

  return {
    requests,
    inbox,
    opportunities,
  }
}

export function toBoardSummaryMap(boardSummaries: PartnerOpportunityBoardSummary[]) {
  return Object.fromEntries(boardSummaries.map((summary) => [summary.opportunityId, summary]))
}
