import type { NewsItem, PartnerType } from '../types/domain'
import type { OpportunityRecord, PartnerAccount, PartnerRequestKind, ProgressResultStatus, SupportRequestType } from './productionTypes'

export const allowedExtensions = new Set(['pdf', 'png', 'jpg', 'jpeg', 'xlsx', 'xls', 'docx', 'hwp'])
export const maxFileSize = 30 * 1024 * 1024
export const partnerZebDisclaimer = '입력자료 기반 예비 검토 결과이며, 최종 인증 판단이 아닙니다.'
export const partnerZebNextStepNotice = 'THEKIE 검토 후 확정 결과와 보완자료 요청을 안내합니다.'
export const businessToday = '2026-06-23'

export function parsePartnerType(value: PartnerType | undefined, fallback: PartnerType): PartnerType {
  if (value === '전략적 파트너' || value === '영업 파트너' || value === '우수 파트너') return value
  return fallback
}

export function parsePartnerStatus(value: PartnerAccount['status'] | undefined, fallback: PartnerAccount['status']): PartnerAccount['status'] {
  if (value === 'approved' || value === 'pending' || value === 'blocked') return value
  return fallback
}

export function parseContentCategory(value: NewsItem['category'] | undefined, fallback: string | undefined): NonNullable<NewsItem['category']> {
  if (value === '공지' || value === '정책 트렌드' || value === '제도 사례' || value === '자료' || value === '사례' || value === '가이드') return value
  if (fallback === '공지' || fallback === '정책 트렌드' || fallback === '제도 사례' || fallback === '자료' || fallback === '사례' || fallback === '가이드') return fallback
  if (fallback?.includes('공지')) return '공지'
  if (fallback?.includes('정책')) return '정책 트렌드'
  if (fallback?.includes('제도')) return '제도 사례'
  if (fallback?.includes('사례')) return '사례'
  if (fallback?.includes('자료')) return '자료'
  if (fallback?.includes('가이드')) return '가이드'
  return '정책 트렌드'
}

export function parsePartnerRequestKind(value: string): PartnerRequestKind {
  if (value === '고객 소개' || value === 'ZEB 검토' || value === '자료 요청' || value === '기술 문의' || value === '지원 요청') return value
  return '고객 소개'
}

export function partnerBenefitSummary(partnerType: PartnerType): string {
  if (partnerType === '전략적 파트너') return '공동 영업, 우선 검토, 프로젝트 협력 범위를 기준으로 혜택 후보가 누적됩니다.'
  if (partnerType === '우수 파트너') return '검토 품질과 반복 성과를 기준으로 우선 지원과 리워드 후보가 누적됩니다.'
  return '고객 소개와 메모 공유 성과를 기준으로 리워드 후보가 누적됩니다.'
}

export function partnerRecommendedActions(partnerType: PartnerType): string[] {
  const base = [
    '고객 상담 메모를 먼저 작성하고 THEKIE에 공유',
    '주소, 용도, 연면적, 층수, 최근 에너지 자료 보유 여부 확인',
  ]
  if (partnerType === '전략적 파트너') return [...base, '공동 제안 가능성이 있는 고객은 고객 소개 문의로 접수']
  if (partnerType === '우수 파트너') return [...base, '검토 완료 후 성공/실패 사유를 메모 댓글로 보완']
  return [...base, '상담 가능성이 낮아도 현장 단서를 짧게 남겨 영업기회 후보로 전환']
}

export function parseOpportunityStage(value: OpportunityRecord['stage'] | undefined, fallback: OpportunityRecord['stage']): OpportunityRecord['stage'] {
  if (value === '상담 예정' || value === '견적 준비' || value === '제안 진행' || value === '계약' || value === '실패' || value === '보류') return value
  return fallback
}

export function parseOpportunityPriority(value: OpportunityRecord['priority'] | undefined, fallback: OpportunityRecord['priority']): OpportunityRecord['priority'] {
  if (value === '낮음' || value === '보통' || value === '높음') return value
  return fallback
}

export function parseCertificationType(value: OpportunityRecord['certificationType'] | undefined, text = ''): OpportunityRecord['certificationType'] {
  if (value === '예비인증' || value === '본인증' || value === '해당없음') return value
  if (text.includes('예비인증')) return '예비인증'
  if (text.includes('본인증')) return '본인증'
  return '해당없음'
}

export function parseProcurementChannel(value: OpportunityRecord['procurementChannel'] | undefined, text = ''): OpportunityRecord['procurementChannel'] {
  if (value === '조달청' || value === '수의/직접' || value === '민간' || value === '기타') return value
  if (text.includes('조달청') || text.includes('나라장터')) return '조달청'
  if (text.includes('수의') || text.includes('직접')) return '수의/직접'
  if (text.includes('민간')) return '민간'
  return '기타'
}

export function parseMinistry(value: OpportunityRecord['ministry'] | undefined, text = ''): OpportunityRecord['ministry'] {
  if (value === '국방부' || value === '국토부' || value === '산업부' || value === '환경부' || value === '지자체' || value === '기타') return value
  if (text.includes('국방부')) return '국방부'
  if (text.includes('국토부')) return '국토부'
  if (text.includes('산업부')) return '산업부'
  if (text.includes('환경부')) return '환경부'
  if (text.includes('시청') || text.includes('군청') || text.includes('구청') || text.includes('지자체')) return '지자체'
  return '기타'
}

export function parseBidStatus(value: OpportunityRecord['bidStatus'] | undefined, text = ''): OpportunityRecord['bidStatus'] {
  if (value === '입찰 전' || value === '입찰 후' || value === '수의 검토' || value === '미정') return value
  if (text.includes('입찰 전') || text.includes('입찰전')) return '입찰 전'
  if (text.includes('입찰 후') || text.includes('입찰후')) return '입찰 후'
  if (text.includes('수의')) return '수의 검토'
  return '미정'
}

export function daysSince(registeredAt: string) {
  const start = Date.parse(`${registeredAt}T00:00:00+09:00`)
  const end = Date.parse(`${businessToday}T00:00:00+09:00`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return 0
  return Math.floor((end - start) / 86_400_000)
}

export function clampMoney(value: number | undefined) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.trunc(value ?? 0))
}

export function clampProbability(value: number | undefined) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.trunc(value ?? 0)))
}

export function extractOpportunityHint(text: string, key: string) {
  const match = text.match(new RegExp(`${key}[:：]?\\s*([^\\n.]+)`))
  return match?.[1]?.trim()
}

export function requireTitle(value: string) {
  const title = value.trim()
  if (!title) throw new Error('제목을 입력해주세요.')
  return title
}

export function requireBody(value: string) {
  const body = value.trim()
  if (!body) throw new Error('본문을 입력해주세요.')
  return body
}

export function normalizeChips(chips: string[] | undefined) {
  return [...new Set((chips ?? []).map((chip) => chip.trim()).filter(Boolean))]
}

export function progressResultStage(resultStatus: ProgressResultStatus): OpportunityRecord['stage'] {
  if (resultStatus === '상담중') return '상담 예정'
  if (resultStatus === '견적제출') return '견적 준비'
  if (resultStatus === '수주') return '계약'
  if (resultStatus === '실패') return '실패'
  return '보류'
}

export function parseSupportRequestType(value: SupportRequestType | undefined): SupportRequestType | undefined {
  if (value === undefined) return undefined
  const allowed: SupportRequestType[] = ['자료 요청', '기술 검토', '견적 방향', '제안서 방향', '동행 미팅', '기타']
  if (!allowed.includes(value)) throw new Error('지원 유형을 확인해주세요.')
  return value
}

export function createTemporaryPassword(partner: PartnerAccount) {
  const entropy = Math.random().toString(36).slice(2, 8)
  const timePart = Date.now().toString(36).slice(-4)
  return `thekie-${partner.id}-${timePart}-${entropy}`
}

export function nextId(items: Array<{ id: number }>) {
  return items.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1
}
