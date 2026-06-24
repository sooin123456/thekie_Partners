import type { PartnerType } from '../types/domain'
import type { AdminPartnerAccount, BoardItemRecord, OpportunityRecord } from '../types/productionContracts'

export type AdminPartnerPerformanceReport = {
  partnerId: number
  partnerName: string
  currentType: PartnerType
  recommendedType: PartnerType
  score: number
  actionLabel: string
  summary: string
  reasons: string[]
  tone: 'info' | 'warning' | 'muted'
}

export function buildAdminPartnerPerformanceReports(
  partners: AdminPartnerAccount[],
  opportunities: OpportunityRecord[],
  boardItems: BoardItemRecord[],
): AdminPartnerPerformanceReport[] {
  return partners.map((partner) => {
    const partnerOpportunities = opportunities.filter((opportunity) => opportunityBelongsToPartner(opportunity, partner))
    const opportunityIds = new Set(partnerOpportunities.map((opportunity) => opportunity.id))
    const partnerBoardItems = boardItems.filter((item) => opportunityIds.has(item.opportunityId))
    const progressItems = partnerBoardItems.filter((item) => item.type === 'progress_result')
    const supportItems = partnerBoardItems.filter((item) => item.type === 'support_request')
    const totalAmount = sumOpportunityAmount(partnerOpportunities, progressItems)
    const averageProbability = averageWinProbability(partnerOpportunities, progressItems)
    const reasons = performanceReasons(partnerOpportunities, progressItems, supportItems, totalAmount, averageProbability)
    const score = performanceScore(partnerOpportunities.length, progressItems.length, supportItems.length, totalAmount, averageProbability)
    const recommendedType = recommendedPartnerType(score, partner.partnerType, progressItems.length)

    return {
      partnerId: partner.id,
      partnerName: partner.partnerName,
      currentType: partner.partnerType,
      recommendedType,
      score,
      actionLabel: actionLabelForPerformance(score, partner.partnerType, recommendedType),
      summary: `영업건 ${partnerOpportunities.length}건 · 실적공유 ${progressItems.length}건 · 지원요청 ${supportItems.length}건 · ${formatKrwShort(totalAmount)} · 평균확률 ${averageProbability}%`,
      reasons,
      tone: score >= 70 ? 'info' as const : score <= 35 ? 'warning' as const : 'muted' as const,
    }
  }).sort((left, right) => right.score - left.score)
}

function opportunityBelongsToPartner(opportunity: OpportunityRecord, partner: AdminPartnerAccount) {
  return opportunity.assignedPartnerIds.includes(partner.id) || opportunity.partnerName === partner.partnerName
}

function sumOpportunityAmount(opportunities: OpportunityRecord[], progressItems: BoardItemRecord[]) {
  const progressAmount = progressItems.reduce((sum, item) => sum + (item.amountKrw ?? 0), 0)
  if (progressAmount > 0) return progressAmount
  return opportunities.reduce((sum, opportunity) => sum + opportunity.dealAmountKrw, 0)
}

function averageWinProbability(opportunities: OpportunityRecord[], progressItems: BoardItemRecord[]) {
  const values = [
    ...progressItems.map((item) => item.winProbability).filter((value): value is number => typeof value === 'number'),
  ]
  if (!values.length) values.push(...opportunities.map((opportunity) => opportunity.winProbability))
  if (!values.length) return 0
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

function performanceScore(opportunityCount: number, progressCount: number, supportCount: number, totalAmount: number, averageProbability: number) {
  let score = 20
  if (opportunityCount > 0) score += 15
  if (supportCount > 0) score += 8
  if (progressCount > 0) score += 20
  if (totalAmount >= 300_000_000) score += 15
  if (averageProbability >= 60) score += 10
  return Math.min(score, 100)
}

function recommendedPartnerType(score: number, currentType: PartnerType, progressCount: number): PartnerType {
  if (score >= 80 && progressCount > 0) return '우수 파트너'
  if (currentType === '전략적 파트너') return '전략적 파트너'
  return '영업 파트너'
}

function actionLabelForPerformance(score: number, currentType: PartnerType, recommendedType: PartnerType) {
  if (score <= 35) return '첫 영업건 배정'
  if (recommendedType !== currentType) return `${recommendedType.replace(' 파트너', '')} 후보 검토`
  if (score >= 70) return '성과 유지 지원'
  return '실적 공유 독려'
}

function performanceReasons(
  opportunities: OpportunityRecord[],
  progressItems: BoardItemRecord[],
  supportItems: BoardItemRecord[],
  totalAmount: number,
  averageProbability: number,
) {
  const reasons: string[] = []
  if (!opportunities.length && !progressItems.length && !supportItems.length) reasons.push('활동 데이터 부족')
  if (totalAmount >= 300_000_000) reasons.push('고액 영업건 공유')
  if (averageProbability >= 60) reasons.push('수주확률 높음')
  if (progressItems.length > 0) reasons.push('실적 공유 있음')
  if (supportItems.length > 0) reasons.push('THEKIE 지원 요청 활용')
  return reasons
}

function formatKrwShort(value: number) {
  if (value >= 100_000_000) {
    const eok = value / 100_000_000
    return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`
  }
  if (value >= 10_000) return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`
  return `${value.toLocaleString('ko-KR')}원`
}
