import type { BoardItemRecord, OpportunityRecord, SupportRequestType } from '../types/productionContracts'
import { buildAdminResponseQualityPatch, buildAdminSupportRequestStatusPlan, recommendAdminResponseAgent } from './adminResponseAgents'

type AdminResponseDraftParent = Pick<BoardItemRecord, 'requestType' | 'title' | 'requestedDueDate' | 'supportStatus'>
type AdminResponseDraftOpportunity = Pick<
  OpportunityRecord,
  'localGovernment'
  | 'ownerDepartment'
  | 'procurementChannel'
  | 'bidStatus'
  | 'expectedCloseDate'
  | 'dealAmountKrw'
  | 'winProbability'
  | 'budgetRange'
  | 'ministry'
  | 'certificationType'
>

export type AdminResponseActionPack = {
  agentName: string
  primaryActionLabel: string
  replyDraft: string
  recommendedStatus: NonNullable<BoardItemRecord['supportStatus']>
  statusActionLabel: string
  internalNote: string
  qualityPatch: string
  checklist: string[]
}

export function buildAdminResponseDraft(parent?: Partial<AdminResponseDraftParent>, opportunity?: AdminResponseDraftOpportunity) {
  const requestType = parent?.requestType
  const prefix = parent?.title ? `${parent.title} 건 확인했습니다.` : '요청 내용 확인했습니다.'
  const agentContext = opportunity ? `\n\n${draftAgentContext(parent, opportunity)}` : ''
  const context = opportunity ? `\n\n${draftContext(opportunity, parent?.requestedDueDate)}` : ''
  return `${prefix}\n${draftBodyForRequestType(requestType)}${agentContext}${context}`
}

export function buildAdminResponseActionPack(
  parent: Partial<AdminResponseDraftParent> | undefined,
  opportunity: AdminResponseDraftOpportunity,
  responseBody = '',
): AdminResponseActionPack {
  const agent = recommendAdminResponseAgent(parent, opportunity)
  const statusPlan = buildAdminSupportRequestStatusPlan(parent ?? {}, opportunity)
  return {
    agentName: agent.agentName,
    primaryActionLabel: '답변 초안 작성',
    replyDraft: buildAdminResponseDraft(parent, opportunity),
    recommendedStatus: statusPlan.recommendedStatus,
    statusActionLabel: statusPlan.actionLabel,
    internalNote: statusPlan.internalNote,
    qualityPatch: buildAdminResponseQualityPatch(parent, opportunity, responseBody),
    checklist: agent.checklist,
  }
}

function draftBodyForRequestType(requestType: SupportRequestType | undefined) {
  if (requestType === '자료 요청') {
    return '고객 설명용 자료와 현장 확인 질문지를 먼저 전달드리겠습니다. 최근 12개월 고지서, 주요 설비 목록, 분전반 사진을 확보해주세요.'
  }
  if (requestType === '기술 검토') {
    return '기술 검토를 위해 도면, 부하 목록, 계량기 설치 현황을 먼저 확인하겠습니다. 부족 자료가 있으면 추가 요청드리겠습니다.'
  }
  if (requestType === '견적 방향') {
    return '예산 범위와 인증/계측 범위를 기준으로 우선 견적 방향을 잡겠습니다. 조달 방식과 마감 일정을 함께 확인해주세요.'
  }
  if (requestType === '제안서 방향') {
    return '고객의 의사결정 기준에 맞춰 제안서 목차와 강조 포인트를 정리하겠습니다. 기관/부서명과 담당자 관심사를 추가로 알려주세요.'
  }
  if (requestType === '동행 미팅') {
    return '미팅 목적, 참석자, 희망 일정, 현장에서 확인할 설비 범위를 알려주시면 동행 가능 여부와 준비자료를 확인하겠습니다.'
  }
  return '확인 후 필요한 자료, 검토 범위, 다음 액션을 정리해서 안내드리겠습니다.'
}

function draftContext(opportunity: AdminResponseDraftOpportunity, requestedDueDate?: string) {
  return [
    '[영업 기준]',
    `- 고객/담당: ${opportunity.localGovernment} · ${opportunity.ownerDepartment}`,
    `- 조달/소관: ${opportunity.procurementChannel} · ${opportunity.bidStatus} · ${opportunity.ministry}`,
    `- 인증/예산: ${opportunity.certificationType} · 예산 ${opportunity.budgetRange}`,
    `- 일정: 마감 ${opportunity.expectedCloseDate || '확인 필요'} · 회신 ${requestedDueDate || '협의 필요'}`,
    `- 금액/확률: ${formatKrwShort(opportunity.dealAmountKrw)} · 수주확률 ${opportunity.winProbability}%`,
  ].join('\n')
}

function draftAgentContext(parent: Partial<AdminResponseDraftParent> | undefined, opportunity: AdminResponseDraftOpportunity) {
  const agent = recommendAdminResponseAgent(parent, opportunity)
  return [
    '[에이전트 기준]',
    `- 담당: ${agent.agentName}`,
    `- 목표: ${agent.responseGoal}`,
    `- 확인 필요: ${agent.checklist.join(', ')}`,
  ].join('\n')
}

function formatKrwShort(value: number) {
  if (value >= 100_000_000) {
    const eok = value / 100_000_000
    return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`
  }
  if (value >= 10_000) return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`
  return `${value.toLocaleString('ko-KR')}원`
}
