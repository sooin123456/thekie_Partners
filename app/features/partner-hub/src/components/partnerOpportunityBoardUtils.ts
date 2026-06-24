import type { BoardItemRecord, OpportunityRecord } from '../types/productionContracts'

export function boardItemTypeLabel(type: BoardItemRecord['type']) {
  const labels: Record<BoardItemRecord['type'], string> = {
    sales_memo: '메모',
    support_request: '지원 요청',
    progress_result: '진행 결과',
    material_notice: '자료',
    status_change: '상태 변경',
    admin_response: 'THEKIE 답변',
    internal_note: '내부 메모',
  }
  return labels[type]
}

export function isOpportunityDueSoon(opportunity: OpportunityRecord, referenceDate = new Date()) {
  if (!opportunity.expectedCloseDate) return false
  const dueAt = new Date(`${opportunity.expectedCloseDate}T00:00:00`)
  if (Number.isNaN(dueAt.getTime())) return false
  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.ceil((dueAt.getTime() - today.getTime()) / 86400000)
  return diffDays >= 0 && diffDays <= 14
}

export function comparePartnerOpportunities(left: OpportunityRecord, right: OpportunityRecord, referenceDate = new Date()) {
  const leftDueSoon = isOpportunityDueSoon(left, referenceDate) ? 1 : 0
  const rightDueSoon = isOpportunityDueSoon(right, referenceDate) ? 1 : 0
  if (leftDueSoon !== rightDueSoon) return rightDueSoon - leftDueSoon
  if (left.daysSinceRegistered !== right.daysSinceRegistered) return left.daysSinceRegistered - right.daysSinceRegistered
  return right.winProbability - left.winProbability
}

export function formatKrw(value: number) {
  if (!value) return '금액 미정'
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(value % 100_000_000 === 0 ? 0 : 1)}억`
  return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만원`
}
