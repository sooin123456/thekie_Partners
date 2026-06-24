import type { MemoStatus } from '../types/domain'
import type { BoardItemVisibility, ProgressResultStatus, SupportRequestStatus, SupportRequestType } from './productionTypes'

export function numberOrUndefined(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : undefined
}

export function parseStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined
}

export function parseOpportunityPriority(value: unknown) {
  if (value === '낮음' || value === '보통' || value === '높음') return value
  return '보통'
}

export function parseOpportunityStage(value: unknown) {
  if (value === '상담 예정' || value === '견적 준비' || value === '제안 진행' || value === '계약' || value === '실패' || value === '보류') return value
  return undefined
}

export function parsePartnerTypeInput(value: unknown) {
  if (value === '전략적 파트너' || value === '영업 파트너' || value === '우수 파트너') return value
  return undefined
}

export function parseMaterialTypeInput(value: unknown) {
  if (value === '고객 설명용' || value === '파트너 필요용' || value === '공지' || value === '정책 트렌드' || value === '제도 사례') return value
  return undefined
}

export function parsePartnerStatusInput(value: unknown) {
  if (value === 'approved' || value === 'pending' || value === 'blocked') return value
  return undefined
}

export function parseContentCategoryInput(value: unknown) {
  if (value === '공지' || value === '정책 트렌드' || value === '제도 사례' || value === '자료' || value === '사례' || value === '가이드') return value
  return undefined
}

export function parsePartnerRequestKindInput(value: unknown) {
  if (value === '고객 소개' || value === 'ZEB 검토' || value === '자료 요청' || value === '기술 문의' || value === '지원 요청') return value
  return '고객 소개'
}

export function parseMemoStatusInput(value: unknown): MemoStatus {
  if (value === '내 메모' || value === '접수됨' || value === '검토중' || value === '추가정보 요청' || value === '제안 준비' || value === '완료' || value === '보류') return value
  return '검토중'
}

export function parseSupportRequestTypeInput(value: unknown): SupportRequestType | undefined {
  if (value === '자료 요청' || value === '기술 검토' || value === '견적 방향' || value === '제안서 방향' || value === '동행 미팅' || value === '기타') return value
  return undefined
}

export function parseProgressResultStatusInput(value: unknown): ProgressResultStatus {
  if (value === '상담중' || value === '견적제출' || value === '수주' || value === '실패' || value === '보류') return value
  return '상담중'
}

export function parseBoardItemVisibilityInput(value: unknown): BoardItemVisibility {
  if (value === 'partner_visible' || value === 'admin_internal') return value
  return 'partner_visible'
}

export function parseSupportRequestStatusInput(value: unknown): SupportRequestStatus {
  if (value === '접수' || value === '답변중' || value === '답변완료' || value === '보류') return value
  return '접수'
}

export function parseCertificationTypeInput(value: unknown) {
  if (value === '예비인증' || value === '본인증' || value === '해당없음') return value
  return undefined
}

export function parseProcurementChannelInput(value: unknown) {
  if (value === '조달청' || value === '수의/직접' || value === '민간' || value === '기타') return value
  return undefined
}

export function parseMinistryInput(value: unknown) {
  if (value === '국방부' || value === '국토부' || value === '산업부' || value === '환경부' || value === '지자체' || value === '기타') return value
  return undefined
}

export function parseBidStatusInput(value: unknown) {
  if (value === '입찰 전' || value === '입찰 후' || value === '수의 검토' || value === '미정') return value
  return undefined
}

export function stringOrUndefined(value: unknown) {
  return typeof value === 'string' ? value : undefined
}
