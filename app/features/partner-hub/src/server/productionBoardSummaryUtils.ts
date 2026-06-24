import type {
  BoardItemRecord,
  OpportunityRecord,
  PartnerOpportunityBoardSummary,
} from './productionTypes'

export function createPartnerOpportunityBoardSummary(
  opportunity: Pick<OpportunityRecord, 'id'>,
  boardItems: BoardItemRecord[],
): PartnerOpportunityBoardSummary {
  const acknowledgedResponseIds = new Set(boardItems
    .filter((item) => item.type === 'status_change' && item.title === 'THEKIE 답변 확인' && item.parentBoardItemId !== undefined)
    .map((item) => item.parentBoardItemId))
  const adminResponses = boardItems.filter((item) => item.type === 'admin_response')
  const latestItem = boardItems[0]

  return {
    opportunityId: opportunity.id,
    totalCount: boardItems.length,
    supportRequestCount: boardItems.filter((item) => item.type === 'support_request').length,
    adminResponseCount: adminResponses.length,
    unacknowledgedAdminResponseCount: adminResponses.filter((item) => !acknowledgedResponseIds.has(item.id)).length,
    latestTitle: latestItem?.title ?? '',
    latestCreatedAt: latestItem?.createdAt ?? '',
  }
}
