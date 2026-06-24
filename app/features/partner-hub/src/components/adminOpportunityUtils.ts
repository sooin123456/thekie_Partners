import type { BoardItemRecord, OpportunityRecord } from '../types/productionContracts'
import { isOpportunityDueSoon } from './partnerOpportunityBoardUtils'

export type OpportunityBoardSummary = {
  totalCount: number
  supportCount: number
  openSupportCount: number
  doneSupportCount: number
  progressResultCount: number
  latestTitle: string
}

export type AdminOpportunitySortMode = '대응필요순' | '등록 빠른순' | '마감순' | '금액순'

export function emptyOpportunityBoardSummary(): OpportunityBoardSummary {
  return {
    totalCount: 0,
    supportCount: 0,
    openSupportCount: 0,
    doneSupportCount: 0,
    progressResultCount: 0,
    latestTitle: '',
  }
}

export function summarizeOpportunityBoard(boardItems: BoardItemRecord[]): OpportunityBoardSummary {
  const supportRequests = boardItems.filter((item) => item.type === 'support_request')
  const progressResults = boardItems.filter((item) => item.type === 'progress_result')
  const respondedSupportIds = new Set(
    boardItems
      .filter((item) => item.type === 'admin_response' && item.parentBoardItemId !== undefined)
      .map((item) => item.parentBoardItemId),
  )
  return {
    totalCount: boardItems.length,
    supportCount: supportRequests.length,
    openSupportCount: supportRequests.filter((item) => item.supportStatus !== '답변완료' && !respondedSupportIds.has(item.id)).length,
    doneSupportCount: supportRequests.filter((item) => item.supportStatus === '답변완료' || respondedSupportIds.has(item.id)).length,
    progressResultCount: progressResults.length,
    latestTitle: boardItems[0]?.title ?? '',
  }
}

export function compareAdminOpportunities(
  left: OpportunityRecord,
  right: OpportunityRecord,
  summaries: Record<number, OpportunityBoardSummary>,
  sortMode: AdminOpportunitySortMode,
  referenceDate = new Date(),
) {
  if (sortMode === '금액순') return right.dealAmountKrw - left.dealAmountKrw
  if (sortMode === '등록 빠른순') return left.daysSinceRegistered - right.daysSinceRegistered
  if (sortMode === '마감순') return compareDateString(left.expectedCloseDate, right.expectedCloseDate)

  const leftSummary = summaries[left.id] ?? emptyOpportunityBoardSummary()
  const rightSummary = summaries[right.id] ?? emptyOpportunityBoardSummary()
  if (leftSummary.openSupportCount !== rightSummary.openSupportCount) return rightSummary.openSupportCount - leftSummary.openSupportCount
  const leftDueSoon = isOpportunityDueSoon(left, referenceDate) ? 1 : 0
  const rightDueSoon = isOpportunityDueSoon(right, referenceDate) ? 1 : 0
  if (leftDueSoon !== rightDueSoon) return rightDueSoon - leftDueSoon
  return left.daysSinceRegistered - right.daysSinceRegistered
}

function compareDateString(leftDate: string, rightDate: string) {
  const leftTime = leftDate ? new Date(`${leftDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER
  const rightTime = rightDate ? new Date(`${rightDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER
  const safeLeftTime = Number.isNaN(leftTime) ? Number.MAX_SAFE_INTEGER : leftTime
  const safeRightTime = Number.isNaN(rightTime) ? Number.MAX_SAFE_INTEGER : rightTime
  return safeLeftTime - safeRightTime
}
