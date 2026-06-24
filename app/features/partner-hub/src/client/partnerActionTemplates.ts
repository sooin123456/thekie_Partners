import type { OpportunityRecord, ProgressResultStatus, SupportRequestType } from '../types/productionContracts'

export type SupportRequestAgentGuide = {
  agentName: string
  titlePlaceholder: string
  requiredFields: string[]
  questionButtons: string[]
  bodyTemplate: string
}

export type SupportRequestCompletenessCheck = {
  score: number
  coveredFields: string[]
  missingFields: string[]
  tone: 'danger' | 'warning' | 'info'
  summary: string
}

type SupportRequestDueOpportunity = Pick<OpportunityRecord, 'bidStatus' | 'expectedCloseDate' | 'dealAmountKrw' | 'winProbability'>

export type SupportRequestDueSuggestion = {
  date: string
  label: string
  reason: string
}

export type SupportRequestClassification = {
  recommendedRequestType: SupportRequestType
  agentName: string
  confidenceLabel: '높음' | '보통' | '낮음'
  actionLabel: string
  reason: string
  missingFields: string[]
  bodyPatch: string
}

export type PartnerSupportRequestComposer = {
  agentName: string
  recommendedRequestType: SupportRequestType
  title: string
  urgencyLabel: string
  urgencyDate: string
  primaryActionLabel: string
  submitReadiness: '제출 가능' | '보완 필요'
  missingFields: string[]
  quickQuestions: string[]
  suggestedBody: string
  tone: 'danger' | 'warning' | 'info'
}

export type ProgressResultAgentCheckInput = {
  resultStatus: ProgressResultStatus
  amountKrw?: number
  expectedCloseDate?: string
  winProbability?: number
  body: string
}

export type ProgressResultAgentCheck = {
  agentName: string
  score: number
  coveredFields: string[]
  missingFields: string[]
  tone: 'danger' | 'warning' | 'info'
  summary: string
  bodyPatch: string
}

export type ProgressResultOpportunitySnapshot = Pick<OpportunityRecord, 'dealAmountKrw' | 'expectedCloseDate' | 'winProbability'>

export type PartnerProgressResultComposer = {
  agentName: string
  primaryActionLabel: string
  shareReadiness: '제출 가능' | '보완 필요'
  suggestedAmountKrw?: number
  suggestedExpectedCloseDate?: string
  suggestedWinProbability?: number
  missingFields: string[]
  quickQuestions: string[]
  suggestedBody: string
  tone: 'danger' | 'warning' | 'info'
}

export type SalesMemoAgentCheck = {
  agentName: string
  score: number
  coveredFields: string[]
  missingFields: string[]
  recommendedChips: string[]
  tone: 'danger' | 'warning' | 'info'
  summary: string
  bodyPatch: string
}

export type PartnerSalesMemoComposer = {
  agentName: string
  title: string
  primaryActionLabel: string
  saveReadiness: '저장 가능' | '보완 필요'
  recommendedChips: string[]
  missingFields: string[]
  quickQuestions: string[]
  suggestedBody: string
  tone: 'danger' | 'warning' | 'info'
}

export const salesMemoTemplates = [
  {
    label: '첫 통화',
    body: '담당자와 첫 통화했습니다. 현재 예산/일정은 미정이고, 관련 자료를 먼저 받아보고 싶다고 했습니다.',
  },
  {
    label: '예산 확인',
    body: '예산 범위를 확인했습니다. 발주 방식과 조달 일정은 추가 확인이 필요합니다.',
  },
  {
    label: '다음 약속',
    body: '다음 미팅/통화 일정을 잡았습니다. 고객이 궁금해한 내용은 THEKIE 자료로 보완하면 좋겠습니다.',
  },
] as const

export function buildSalesMemoAgentCheck(body: string, selectedChips: string[] = []): SalesMemoAgentCheck {
  const normalizedBody = normalizeText(body)
  const coveredFields = salesMemoRequiredFields.filter((field) => salesMemoFieldCovered(field, normalizedBody, selectedChips))
  const missingFields = salesMemoRequiredFields.filter((field) => !coveredFields.includes(field))
  const score = salesMemoRequiredFields.length ? Math.round((coveredFields.length / salesMemoRequiredFields.length) * 100) : 100
  return {
    agentName: '메모 정리 에이전트',
    score,
    coveredFields,
    missingFields,
    recommendedChips: recommendSalesMemoChips(normalizedBody, selectedChips),
    tone: missingFields.length === 0 ? 'info' : coveredFields.length === 0 ? 'danger' : 'warning',
    summary: missingFields.length === 0 ? '메모 공유 항목 반영 완료' : `${missingFields.length}개 항목 보완 필요`,
    bodyPatch: buildSalesMemoMissingFieldPatch(missingFields),
  }
}

export function buildPartnerSalesMemoComposer(body: string, selectedChips: string[] = []): PartnerSalesMemoComposer {
  const check = buildSalesMemoAgentCheck(body, selectedChips)
  const saveReadiness = check.missingFields.length ? '보완 필요' : '저장 가능'
  return {
    agentName: check.agentName,
    title: buildSalesMemoTitle(body),
    primaryActionLabel: saveReadiness === '저장 가능' ? '정리된 메모로 저장' : '부족 항목 보완',
    saveReadiness,
    recommendedChips: check.recommendedChips,
    missingFields: check.missingFields,
    quickQuestions: salesMemoQuickQuestions(check.missingFields),
    suggestedBody: buildSalesMemoSuggestedBody(body, check.missingFields),
    tone: check.tone,
  }
}

export function supportRequestTemplate(requestType: SupportRequestType) {
  const templates: Record<SupportRequestType, string> = {
    '자료 요청': '고객에게 전달할 설명자료가 필요합니다. 대상은 기관/담당자이며, 쉽게 설명 가능한 자료 위주로 부탁드립니다.',
    '기술 검토': '현장 조건상 가능한 구성인지 검토가 필요합니다. 현재 확인한 정보와 부족한 정보를 아래에 적었습니다.',
    '견적 방향': '예산 범위에 맞는 견적 방향이 필요합니다. 필수 포함 항목과 제외해도 되는 항목을 알려주세요.',
    '제안서 방향': '제안서에 들어갈 핵심 메시지와 강조 포인트가 필요합니다. 발주처가 중요하게 보는 기준을 반영하고 싶습니다.',
    '동행 미팅': '고객 미팅 동행 가능 여부를 확인하고 싶습니다. 일정 후보와 미팅 목적은 아래와 같습니다.',
    기타: 'THEKIE 확인이 필요한 내용이 있습니다. 고객 질문과 현재까지 확인한 내용을 아래에 정리했습니다.',
  }
  return templates[requestType]
}

export function buildSupportRequestAgentGuide(requestType: SupportRequestType): SupportRequestAgentGuide {
  const guideMap: Record<SupportRequestType, Omit<SupportRequestAgentGuide, 'titlePlaceholder'>> = {
    '자료 요청': {
      agentName: '자료/세일즈 지원 에이전트',
      requiredFields: ['고객 설명 목적', '필요 자료 형식', '전달 대상'],
      questionButtons: ['고객에게 어떤 설명이 필요한가요?', '자료를 받을 담당자는 누구인가요?', '언제까지 전달해야 하나요?'],
      bodyTemplate: '[고객 설명 목적]\n\n[필요 자료 형식]\n\n[전달 대상/마감]\n',
    },
    '기술 검토': {
      agentName: '기술 검토 에이전트',
      requiredFields: ['현장 조건', '계량기 설치 현황', '도면/설비자료 보유 여부'],
      questionButtons: ['현장 조건을 어디까지 확인했나요?', '계량기/분전반 사진이 있나요?', '도면이나 설비 목록을 받을 수 있나요?'],
      bodyTemplate: '[현장 조건]\n\n[계량기 설치 현황]\n\n[도면/설비자료 보유 여부]\n',
    },
    '견적 방향': {
      agentName: '견적/제안 에이전트',
      requiredFields: ['예산 범위', '조달 방식', '필수/선택 구성'],
      questionButtons: ['예산 범위가 정해졌나요?', '조달청/수의/민간 중 무엇인가요?', '반드시 포함해야 할 범위가 있나요?'],
      bodyTemplate: '[예산 범위]\n\n[조달 방식]\n\n[필수/선택 구성]\n',
    },
    '제안서 방향': {
      agentName: '견적/제안 에이전트',
      requiredFields: ['발주처 의사결정 기준', '핵심 제안 메시지', '사례/제도 근거'],
      questionButtons: ['발주처가 가장 중요하게 보는 기준은 무엇인가요?', '강조하고 싶은 제안 메시지가 있나요?', '필요한 사례나 제도 근거가 있나요?'],
      bodyTemplate: '[발주처 의사결정 기준]\n\n[핵심 제안 메시지]\n\n[사례/제도 근거]\n',
    },
    '동행 미팅': {
      agentName: '미팅 동행 에이전트',
      requiredFields: ['미팅 후보 일정', '참석자/역할', '현장 확인 범위'],
      questionButtons: ['가능한 미팅 일정은 언제인가요?', '고객 측 참석자는 누구인가요?', '현장에서 확인해야 할 범위는 무엇인가요?'],
      bodyTemplate: '[미팅 후보 일정]\n\n[참석자/역할]\n\n[현장 확인 범위]\n',
    },
    기타: {
      agentName: '영업 코디네이션 에이전트',
      requiredFields: ['요청 핵심', '부족 정보', '다음 액션'],
      questionButtons: ['THEKIE가 무엇을 도와주면 되나요?', '아직 확인하지 못한 정보는 무엇인가요?', '다음에 해야 할 액션은 무엇인가요?'],
      bodyTemplate: '[요청 핵심]\n\n[부족 정보]\n\n[다음 액션]\n',
    },
  }
  const guide = guideMap[requestType]
  return {
    ...guide,
    titlePlaceholder: `${requestType} 지원 요청`,
  }
}

export function buildSupportRequestCompletenessCheck(
  requestType: SupportRequestType,
  body: string,
): SupportRequestCompletenessCheck {
  const guide = buildSupportRequestAgentGuide(requestType)
  const normalizedBody = normalizeText(body)
  const coveredFields = guide.requiredFields.filter((field) => normalizedBody.includes(normalizeText(field)))
  const missingFields = guide.requiredFields.filter((field) => !coveredFields.includes(field))
  const score = guide.requiredFields.length ? Math.round((coveredFields.length / guide.requiredFields.length) * 100) : 100

  return {
    score,
    coveredFields,
    missingFields,
    tone: missingFields.length === 0 ? 'info' : coveredFields.length === 0 ? 'danger' : 'warning',
    summary: missingFields.length === 0 ? '요청 항목 반영 완료' : `${missingFields.length}개 항목 보완 필요`,
  }
}

export function buildSupportRequestClassification(
  body: string,
  currentRequestType: SupportRequestType,
): SupportRequestClassification {
  const normalizedBody = normalizeText(body)
  const scoredTypes = supportRequestTypeSignals.map((signal) => ({
    requestType: signal.requestType,
    score: signal.keywords.filter((keyword) => normalizedBody.includes(normalizeText(keyword))).length,
    matchedKeywords: signal.keywords.filter((keyword) => normalizedBody.includes(normalizeText(keyword))),
  })).sort((left, right) => right.score - left.score)
  const top = scoredTypes[0]
  const recommendedRequestType = top.score > 0 ? top.requestType : currentRequestType
  const guide = buildSupportRequestAgentGuide(recommendedRequestType)
  const completeness = buildSupportRequestCompletenessCheck(recommendedRequestType, body)
  const confidenceLabel = top.score >= 2 ? '높음' : top.score === 1 ? '보통' : '낮음'

  return {
    recommendedRequestType,
    agentName: guide.agentName,
    confidenceLabel,
    actionLabel: recommendedRequestType === currentRequestType ? '현재 분류 유지' : `${recommendedRequestType}로 전환`,
    reason: top.matchedKeywords.length ? `${top.matchedKeywords.join(', ')} 단서가 있습니다.` : '명확한 단서가 부족해 현재 선택을 유지합니다.',
    missingFields: completeness.missingFields,
    bodyPatch: buildSupportRequestMissingFieldPatch(completeness.missingFields),
  }
}

export function buildSupportRequestDueSuggestion(
  requestType: SupportRequestType,
  opportunity: SupportRequestDueOpportunity,
  workDate = new Date().toISOString().slice(0, 10),
): SupportRequestDueSuggestion {
  const urgentRequest = requestType === '기술 검토' || requestType === '견적 방향' || requestType === '제안서 방향'
  const highImpact = opportunity.dealAmountKrw >= 300_000_000 || opportunity.winProbability >= 60
  const dueSoon = daysBetween(workDate, opportunity.expectedCloseDate) <= 7
  if (opportunity.bidStatus === '입찰 전' && (urgentRequest || highImpact || dueSoon)) {
    return {
      date: workDate,
      label: '오늘 회신',
      reason: '입찰 전 단계라 빠른 THEKIE 확인이 필요합니다.',
    }
  }
  if (requestType === '자료 요청') {
    return {
      date: addDays(workDate, 1),
      label: '내일 회신',
      reason: '자료 준비와 고객 전달 일정을 맞추기 위한 기본 추천입니다.',
    }
  }
  return {
    date: addDays(workDate, 2),
    label: '2일 내 회신',
    reason: '내부 검토 시간을 고려한 기본 추천입니다.',
  }
}

export function buildPartnerSupportRequestComposer(
  body: string,
  currentRequestType: SupportRequestType,
  opportunity: SupportRequestDueOpportunity,
  workDate = new Date().toISOString().slice(0, 10),
): PartnerSupportRequestComposer {
  const classification = buildSupportRequestClassification(body, currentRequestType)
  const guide = buildSupportRequestAgentGuide(classification.recommendedRequestType)
  const completeness = buildSupportRequestCompletenessCheck(classification.recommendedRequestType, body)
  const dueSuggestion = buildSupportRequestDueSuggestion(classification.recommendedRequestType, opportunity, workDate)
  const submitReadiness = completeness.missingFields.length ? '보완 필요' : '제출 가능'
  const primaryActionLabel = submitReadiness === '제출 가능'
    ? '이대로 지원 요청'
    : classification.recommendedRequestType === currentRequestType
      ? '누락 항목 보완'
      : `${classification.recommendedRequestType}로 전환하고 보완`

  return {
    agentName: guide.agentName,
    recommendedRequestType: classification.recommendedRequestType,
    title: guide.titlePlaceholder,
    urgencyLabel: dueSuggestion.label,
    urgencyDate: dueSuggestion.date,
    primaryActionLabel,
    submitReadiness,
    missingFields: completeness.missingFields,
    quickQuestions: guide.questionButtons.filter((question) => (
      completeness.missingFields.some((field) => question.includes(field.split('/')[0]) || question.includes(field))
    )).concat(guide.questionButtons.filter((question) => (
      !completeness.missingFields.some((field) => question.includes(field.split('/')[0]) || question.includes(field))
    ))).slice(0, 3),
    suggestedBody: buildPartnerSupportSuggestedBody(body, guide.bodyTemplate, completeness.missingFields),
    tone: submitReadiness === '제출 가능' ? 'info' : dueSuggestion.label === '오늘 회신' ? 'danger' : 'warning',
  }
}

export function progressResultTemplate(status: ProgressResultStatus) {
  const templates: Record<ProgressResultStatus, string> = {
    상담중: '상담이 계속 진행 중입니다. 고객 반응과 다음 확인할 내용을 정리했습니다.',
    견적제출: '견적을 제출했거나 제출 예정입니다. 금액, 제출일, 고객 반응을 아래에 남깁니다.',
    수주: '수주 가능성이 높거나 수주가 확정되었습니다. 계약/착수 일정과 금액을 공유합니다.',
    실패: '이번 건은 실패로 판단됩니다. 실패 사유와 다음에 보완할 점을 남깁니다.',
    보류: '고객 사정 또는 예산/일정 문제로 보류되었습니다. 재접촉 시점과 조건을 남깁니다.',
  }
  return templates[status]
}

export function buildProgressResultAgentCheck(input: ProgressResultAgentCheckInput): ProgressResultAgentCheck {
  const requiredFields = progressRequiredFields(input.resultStatus)
  const coveredFields = requiredFields.filter((field) => progressFieldCovered(field, input))
  const missingFields = requiredFields.filter((field) => !coveredFields.includes(field))
  const score = requiredFields.length ? Math.round((coveredFields.length / requiredFields.length) * 100) : 100
  return {
    agentName: '영업 실적 공유 에이전트',
    score,
    coveredFields,
    missingFields,
    tone: missingFields.length === 0 ? 'info' : coveredFields.length <= 1 ? 'danger' : 'warning',
    summary: missingFields.length === 0 ? '실적 공유 항목 반영 완료' : `${missingFields.length}개 항목 보완 필요`,
    bodyPatch: buildProgressMissingFieldPatch(missingFields),
  }
}

export function buildPartnerProgressResultComposer(
  input: ProgressResultAgentCheckInput,
  opportunity: ProgressResultOpportunitySnapshot,
): PartnerProgressResultComposer {
  const check = buildProgressResultAgentCheck(input)
  const shareReadiness = check.missingFields.length ? '보완 필요' : '제출 가능'
  return {
    agentName: check.agentName,
    primaryActionLabel: shareReadiness === '제출 가능' ? '이대로 실적 공유' : '실적 정보 보완',
    shareReadiness,
    suggestedAmountKrw: input.amountKrw ?? opportunity.dealAmountKrw,
    suggestedExpectedCloseDate: input.expectedCloseDate || opportunity.expectedCloseDate,
    suggestedWinProbability: input.winProbability ?? suggestedProgressProbability(input.resultStatus, opportunity.winProbability),
    missingFields: check.missingFields,
    quickQuestions: progressQuickQuestions(check.missingFields),
    suggestedBody: buildProgressSuggestedBody(input.body, check.missingFields),
    tone: shareReadiness === '제출 가능' ? 'info' : check.tone,
  }
}

const supportRequestTypeSignals: { requestType: SupportRequestType; keywords: string[] }[] = [
  { requestType: '기술 검토', keywords: ['현장', '계량기', '분전반', '도면', '설비', '설치', '가능'] },
  { requestType: '견적 방향', keywords: ['견적', '예산', '금액', '비용', '범위', '조달'] },
  { requestType: '제안서 방향', keywords: ['제안서', '제안', '사례', '근거', '강조', '메시지'] },
  { requestType: '자료 요청', keywords: ['자료', '소개서', '설명', '브로셔', '전달'] },
  { requestType: '동행 미팅', keywords: ['미팅', '동행', '방문', '일정', '참석'] },
]

const salesMemoRequiredFields = ['고객/기관', '담당자', '예산', '일정', '입찰상태'] as const

function salesMemoFieldCovered(field: string, normalizedBody: string, selectedChips: string[]) {
  if (field === '예산') return selectedChips.includes('예산 확인') || ['예산', '금액', '억', '만원'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))
  if (field === '일정') return selectedChips.includes('일정 확인') || ['일정', '마감', '미팅', '통화', '다음', '월', '일'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))
  if (field === '입찰상태') return ['입찰', '조달', '수의', '민간', '발주'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))
  if (field === '담당자') return ['담당자', '주무관', '팀장', '과장', '부서'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))
  return ['고객', '기관', '공장', '센터', '학교', '청사', '현장'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))
}

function recommendSalesMemoChips(normalizedBody: string, selectedChips: string[]) {
  const chips = new Set(selectedChips)
  if (['예산', '금액', '억', '만원'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))) chips.add('예산 확인')
  if (['일정', '마감', '미팅', '통화', '다음'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))) chips.add('일정 확인')
  if (['자료', '소개서', '설명'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))) chips.add('자료 요청 예정')
  if (['반응', '관심', '긍정', '부정'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))) chips.add('담당자 반응')
  return Array.from(chips)
}

function buildSalesMemoMissingFieldPatch(missingFields: string[]) {
  if (!missingFields.length) return ''
  return missingFields.map((field) => `[${field}]\n`).join('\n')
}

function buildSalesMemoSuggestedBody(body: string, missingFields: string[]) {
  const trimmedBody = body.trim()
  const patch = buildSalesMemoMissingFieldPatch(missingFields)
  if (!patch) return trimmedBody
  return trimmedBody ? `${trimmedBody}\n\n${patch}` : patch
}

function buildSalesMemoTitle(body: string) {
  const compactBody = body.trim()
  const normalizedBody = normalizeText(compactBody)
  const localMatch = compactBody.match(/([가-힣A-Za-z0-9]+(?:시|군|구|청|공사|공단|학교|병원|센터|공장))\s*([가-힣A-Za-z0-9]+(?:과|팀|부|실|센터))?/)
  if (localMatch) return `${[localMatch[1], localMatch[2]].filter(Boolean).join(' ')} 영업 메모`
  if (['공장', '센터', '학교', '청사', '병원'].some((keyword) => normalizedBody.includes(normalizeText(keyword)))) return '현장 영업 메모'
  return '영업 메모'
}

function salesMemoQuickQuestions(missingFields: string[]) {
  const questions: Record<string, string> = {
    '고객/기관': '고객/기관은 어디인가요?',
    담당자: '담당자 이름과 부서는 누구인가요?',
    예산: '예산 범위나 예상 금액은 얼마인가요?',
    일정: '다음 통화/미팅 또는 마감 일정은 언제인가요?',
    입찰상태: '입찰 전/후 또는 조달 방식은 무엇인가요?',
  }
  return missingFields.map((field) => questions[field]).filter((question): question is string => Boolean(question))
}

function buildSupportRequestMissingFieldPatch(missingFields: string[]) {
  if (!missingFields.length) return ''
  return missingFields.map((field) => `[${field}]\n`).join('\n')
}

function buildPartnerSupportSuggestedBody(body: string, bodyTemplate: string, missingFields: string[]) {
  const trimmedBody = body.trim()
  if (!missingFields.length) return trimmedBody || bodyTemplate
  const patch = buildSupportRequestMissingFieldPatch(missingFields)
  return trimmedBody ? `${trimmedBody}\n\n${patch}` : bodyTemplate
}

function progressRequiredFields(status: ProgressResultStatus) {
  if (status === '수주') return ['금액', '종료/착수 일정', '수주 확률', '계약/착수 근거']
  if (status === '견적제출') return ['금액', '제출/마감 일정', '고객 반응', '다음 액션']
  if (status === '실패') return ['금액', '실패 사유', '다음 보완점']
  if (status === '보류') return ['보류 사유', '재접촉 시점', '다음 액션']
  return ['고객 반응', '다음 액션', '예상 마감']
}

function progressFieldCovered(field: string, input: ProgressResultAgentCheckInput) {
  const normalizedBody = normalizeText(input.body)
  if (field === '금액') return Number.isFinite(input.amountKrw) && (input.amountKrw ?? 0) > 0
  if (field === '종료/착수 일정' || field === '제출/마감 일정' || field === '예상 마감' || field === '재접촉 시점') return Boolean(input.expectedCloseDate)
  if (field === '수주 확률') return Number.isFinite(input.winProbability)
  return normalizedBody.includes(normalizeText(field)) || progressFieldKeywords[field]?.some((keyword) => normalizedBody.includes(normalizeText(keyword))) === true
}

const progressFieldKeywords: Record<string, string[]> = {
  '계약/착수 근거': ['계약', '착수', '발주', '확정'],
  '고객 반응': ['반응', '검토', '긍정', '부정', '관심'],
  '다음 액션': ['다음', '액션', '확인', '연락', '미팅'],
  '실패 사유': ['실패', '탈락', '예산', '일정', '경쟁'],
  '다음 보완점': ['보완', '개선', '다음', '재시도'],
  '보류 사유': ['보류', '대기', '연기', '예산', '일정'],
}

function buildProgressMissingFieldPatch(missingFields: string[]) {
  if (!missingFields.length) return ''
  return missingFields.map((field) => `[${field}]\n`).join('\n')
}

function buildProgressSuggestedBody(body: string, missingFields: string[]) {
  const trimmedBody = body.trim()
  const patch = buildProgressMissingFieldPatch(missingFields)
  if (!patch) return trimmedBody
  return trimmedBody ? `${trimmedBody}\n\n${patch}` : patch
}

function suggestedProgressProbability(status: ProgressResultStatus, currentProbability: number) {
  if (status === '수주') return Math.max(currentProbability, 90)
  if (status === '견적제출') return Math.max(currentProbability, 60)
  if (status === '실패') return 0
  if (status === '보류') return Math.min(currentProbability, 30)
  return currentProbability
}

function progressQuickQuestions(missingFields: string[]) {
  const questions: Record<string, string> = {
    금액: '최종 금액은 얼마인가요?',
    '종료/착수 일정': '계약 또는 착수 일정은 언제인가요?',
    '제출/마감 일정': '견적 제출일 또는 마감일은 언제인가요?',
    '수주 확률': '현재 수주 확률은 몇 %인가요?',
    '계약/착수 근거': '계약/착수 근거가 무엇인가요?',
    '고객 반응': '고객 반응은 긍정/보류/부정 중 무엇인가요?',
    '다음 액션': '다음 액션은 무엇인가요?',
    '실패 사유': '실패 사유는 무엇인가요?',
    '다음 보완점': '다음에 보완할 점은 무엇인가요?',
    '보류 사유': '보류 사유는 무엇인가요?',
    '재접촉 시점': '재접촉 시점은 언제인가요?',
    '예상 마감': '예상 마감일은 언제인가요?',
  }
  return missingFields.map((field) => questions[field]).filter((question): question is string => Boolean(question))
}

function normalizeText(value: string) {
  return value.replace(/\s|\/|·|,|\.|\(|\)|-/g, '').toLowerCase()
}

function addDays(dateString: string, days: number) {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function daysBetween(leftDate: string, rightDate: string) {
  const left = Date.parse(`${leftDate}T00:00:00`)
  const right = Date.parse(`${rightDate}T00:00:00`)
  if (!Number.isFinite(left) || !Number.isFinite(right)) return Number.MAX_SAFE_INTEGER
  return Math.ceil((right - left) / 86400000)
}
