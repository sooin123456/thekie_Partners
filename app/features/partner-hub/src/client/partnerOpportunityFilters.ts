import type { OpportunityRecord, PartnerOpportunityBoardSummary } from '../server/productionWorkflow'

export const partnerOpportunityFilters = ['전체', '답변 확인', '마감 임박', '높은 우선순위', '입찰 후', '결과 공유'] as const
export type PartnerOpportunityFilter = (typeof partnerOpportunityFilters)[number]

export function filterPartnerOpportunities(
  opportunities: OpportunityRecord[],
  boardSummaries: Record<number, PartnerOpportunityBoardSummary>,
  activeFilter: PartnerOpportunityFilter,
) {
  return opportunities.filter((opportunity) => {
    if (activeFilter === '답변 확인') return (boardSummaries[opportunity.id]?.unacknowledgedAdminResponseCount ?? 0) > 0
    if (activeFilter === '마감 임박') return isOpportunityDueSoonForPartner(opportunity)
    if (activeFilter === '높은 우선순위') return opportunity.priority === '높음'
    if (activeFilter === '입찰 후') return opportunity.bidStatus === '입찰 후'
    if (activeFilter === '결과 공유') return ['상담 예정', '견적 준비', '제안 진행'].includes(opportunity.stage)
    return true
  })
}

function isOpportunityDueSoonForPartner(opportunity: OpportunityRecord) {
  const close = new Date(`${opportunity.expectedCloseDate}T00:00:00+09:00`)
  const today = new Date('2026-06-23T00:00:00+09:00')
  if (Number.isNaN(close.getTime())) return false
  const diffDays = Math.ceil((close.getTime() - today.getTime()) / 86_400_000)
  return diffDays >= 0 && diffDays <= 14
}
