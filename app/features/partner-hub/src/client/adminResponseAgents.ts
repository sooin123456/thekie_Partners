import type { AdminBoardInboxItem, BoardItemRecord, BoardItemVisibility, OpportunityRecord, SupportRequestStatus } from '../server/productionWorkflow'

type ResponseAgentParent = Pick<BoardItemRecord, 'requestType' | 'title' | 'requestedDueDate'>
type SupportRequestStatusParent = Pick<BoardItemRecord, 'requestType' | 'title' | 'requestedDueDate' | 'supportStatus'>
type ResponseAgentOpportunity = Pick<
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

export type AdminAgentProfile = {
  name: string
  triggers: ResponseAgentParent['requestType'][]
  responseGoal: string
  checklist: string[]
}

export const adminAgentProfiles: AdminAgentProfile[] = [
  {
    name: '자료/세일즈 지원 에이전트',
    triggers: ['자료 요청'],
    responseGoal: '고객에게 바로 전달 가능한 설명 자료와 필수 확보자료를 정리합니다.',
    checklist: ['고객 설명 자료', '최근 12개월 고지서', '분전반/주요 설비 사진'],
  },
  {
    name: '기술 검토 에이전트',
    triggers: ['기술 검토'],
    responseGoal: '현장 조건, 계량기 설치 가능성, 설비/도면 부족자료를 확인합니다.',
    checklist: ['계량기 설치 현황', '부하/설비 목록', '도면 또는 단선결선도'],
  },
  {
    name: '견적/제안 에이전트',
    triggers: ['견적 방향', '제안서 방향'],
    responseGoal: '예산, 조달 방식, 제안 메시지 기준으로 견적/제안 방향을 정리합니다.',
    checklist: ['예산 범위', '조달 방식', '필수/선택 구성 분리'],
  },
  {
    name: '미팅 동행 에이전트',
    triggers: ['동행 미팅'],
    responseGoal: '미팅 목적, 참석자, 현장 확인 범위와 THEKIE 동행 가능 여부를 정리합니다.',
    checklist: ['미팅 후보 일정', '참석자/역할', '현장 확인 범위'],
  },
  {
    name: '영업 코디네이션 에이전트',
    triggers: ['기타'],
    responseGoal: '요청 핵심, 부족 정보, 다음 액션을 정리해 내부 대응을 연결합니다.',
    checklist: ['요청 핵심 정리', '부족 정보 확인', '다음 액션 지정'],
  },
]

export type AdminResponseAgentRecommendation = {
  agentName: string
  responseGoal: string
  slaLabel: string
  tone: 'danger' | 'warning' | 'info'
  checklist: string[]
  handoffNote: string
}

export type AdminResponseAgentWorkload = {
  agentName: string
  openCount: number
  urgentCount: number
  unansweredCount: number
  waitingCount: number
  heldCount: number
  tone: 'danger' | 'warning' | 'info'
  topRequestTitle: string
  topHandoffNote: string
}

export type AdminAgentOperationReport = {
  agentName: string
  riskLabel: '긴급' | '주의' | '대기' | '정상'
  actionLabel: string
  operationSummary: string
  qualityFocus: string[]
  tone: 'danger' | 'warning' | 'info' | 'muted'
}

export type AdminAgentEscalation = {
  boardItemId: number
  agentName: string
  severity: 'critical' | 'warning'
  title: string
  message: string
  actionLabel: string
}

export type AdminAgentEscalationBriefing = {
  title: string
  summary: string
  body: string
  criticalCount: number
  warningCount: number
}

export type AdminAgentEscalationBadge = {
  label: '긴급' | '주의'
  message: string
  actionLabel: string
  tone: 'danger' | 'warning'
}

export type AdminBoardInboxTriagePlan = {
  agentName: string
  rankLabel: '긴급' | '우선' | '일반' | '대기' | '완료'
  tone: 'danger' | 'warning' | 'info' | 'muted'
  nextAction: string
  reason: string
  checklistPreview: string[]
}

export type AdminSupportRequestStatusPlan = {
  recommendedStatus: SupportRequestStatus
  actionLabel: string
  tone: 'danger' | 'warning' | 'info' | 'muted'
  internalNote: string
}

export type AdminAgentActionLogItem = {
  boardItemId: number
  agentName: string
  requestTitle: string
  supportStatus: SupportRequestStatus
  responseCount: number
  internalNoteCount: number
  nextAction: string
  latestAt: string
  tone: 'danger' | 'warning' | 'info' | 'muted'
}

export type AdminResponseQualityCheck = {
  agentName: string
  score: number
  coveredItems: string[]
  missingItems: string[]
  tone: 'danger' | 'warning' | 'info'
  summary: string
}

export type AdminBoardResponseCommand = {
  stageLabel: '답변 작성' | '확인 대기' | '보류 점검' | '종결 확인'
  primaryButtonLabel: string
  recommendedVisibility: BoardItemVisibility
  recommendedStatus: SupportRequestStatus
  inputPrompt: string
  operatorHint: string
  suggestedBody: string
  warningItems: string[]
  tone: 'danger' | 'warning' | 'info' | 'muted'
}

export function recommendAdminResponseAgent(
  parent: Partial<ResponseAgentParent> | undefined,
  opportunity: ResponseAgentOpportunity,
  workDate = new Date().toISOString().slice(0, 10),
): AdminResponseAgentRecommendation {
  const profile = agentProfileForRequest(parent?.requestType)
  const checklist = checklistForRequest(parent?.requestType)
  const slaLabel = buildSlaLabel(parent?.requestedDueDate, workDate)
  const impactHigh = opportunity.dealAmountKrw >= 300_000_000 || opportunity.winProbability >= 60 || opportunity.bidStatus === '입찰 전'
  return {
    agentName: profile.name,
    responseGoal: profile.responseGoal,
    slaLabel,
    tone: slaLabel === '회신 지연' || impactHigh ? 'danger' : slaLabel === '오늘 회신' ? 'warning' : 'info',
    checklist,
    handoffNote: `${opportunity.localGovernment} ${opportunity.ownerDepartment} · ${opportunity.procurementChannel}/${opportunity.bidStatus} · ${formatKrwShort(opportunity.dealAmountKrw)} · ${opportunity.winProbability}%`,
  }
}

export function summarizeAdminResponseAgentWorkloads(
  items: AdminBoardInboxItem[],
  workDate = new Date().toISOString().slice(0, 10),
): AdminResponseAgentWorkload[] {
  const workloads = new Map<string, AdminResponseAgentWorkload>()
  items
    .filter((item) => item.status !== '확인완료')
    .forEach((item) => {
      const recommendation = recommendAdminResponseAgent(item, inboxItemToOpportunity(item), workDate)
      const current = workloads.get(recommendation.agentName)
      const urgent = recommendation.slaLabel === '회신 지연' || recommendation.slaLabel === '오늘 회신'
      if (!current) {
        workloads.set(recommendation.agentName, {
          agentName: recommendation.agentName,
          openCount: 1,
          urgentCount: urgent ? 1 : 0,
          unansweredCount: item.status === '미답변' ? 1 : 0,
          waitingCount: item.status === '확인대기' ? 1 : 0,
          heldCount: item.status === '보류' ? 1 : 0,
          tone: urgent ? recommendation.slaLabel === '회신 지연' ? 'danger' : 'warning' : recommendation.tone,
          topRequestTitle: item.title,
          topHandoffNote: recommendation.handoffNote,
        })
        return
      }
      current.openCount += 1
      if (urgent) current.urgentCount += 1
      if (item.status === '미답변') current.unansweredCount += 1
      if (item.status === '확인대기') current.waitingCount += 1
      if (item.status === '보류') current.heldCount += 1
      if (current.tone !== 'danger' && recommendation.tone === 'danger') current.tone = 'danger'
      else if (current.tone === 'info' && (recommendation.tone === 'warning' || urgent)) current.tone = 'warning'
    })

  return [...workloads.values()].sort((left, right) => {
    const urgentDiff = right.urgentCount - left.urgentCount
    if (urgentDiff !== 0) return urgentDiff
    return right.openCount - left.openCount
  })
}

export function summarizeAdminAgentOperations(
  items: AdminBoardInboxItem[],
  workDate = new Date().toISOString().slice(0, 10),
): AdminAgentOperationReport[] {
  return summarizeAdminResponseAgentWorkloads(items, workDate).map((workload) => {
    const profile = adminAgentProfiles.find((item) => item.name === workload.agentName)
    return {
      agentName: workload.agentName,
      riskLabel: operationRiskLabel(workload),
      actionLabel: operationActionLabel(workload),
      operationSummary: operationSummary(workload),
      qualityFocus: (profile?.checklist ?? []).slice(0, 2),
      tone: operationTone(workload),
    }
  })
}

export function buildAdminAgentEscalations(
  items: AdminBoardInboxItem[],
  workDate = new Date().toISOString().slice(0, 10),
): AdminAgentEscalation[] {
  return items
    .filter((item) => item.status !== '확인완료')
    .map((item) => {
      const overdue = isBeforeWorkDate(item.requestedDueDate, workDate)
      const dueToday = isSameWorkDate(item.requestedDueDate, workDate)
      const highImpact = item.dealAmountKrw >= 300_000_000 || item.winProbability >= 60
      if (!overdue && !dueToday && !(highImpact && item.status === '미답변')) return undefined
      const agent = recommendAdminResponseAgent(item, inboxItemToOpportunity(item), workDate)
      const reasons = [
        overdue ? '회신 지연' : dueToday ? '오늘 회신' : '',
        highImpact ? '수주 영향 높음' : '',
        item.status,
      ].filter(Boolean)
      return {
        boardItemId: item.boardItemId,
        agentName: agent.agentName,
        severity: overdue || (highImpact && item.status === '미답변') ? 'critical' as const : 'warning' as const,
        title: item.title,
        message: reasons.join(' · '),
        actionLabel: overdue || highImpact ? '즉시 답변 초안 작성' : '오늘 중 답변 작성',
      }
    })
    .filter((item): item is AdminAgentEscalation => item !== undefined)
    .sort((left, right) => severityWeight(left.severity) - severityWeight(right.severity))
}

export function buildAdminAgentEscalationBriefing(
  items: AdminBoardInboxItem[],
  workDate = new Date().toISOString().slice(0, 10),
): AdminAgentEscalationBriefing {
  const escalations = buildAdminAgentEscalations(items, workDate)
  const criticalCount = escalations.filter((item) => item.severity === 'critical').length
  const warningCount = escalations.filter((item) => item.severity === 'warning').length
  if (!escalations.length) {
    return {
      title: '에이전트 에스컬레이션 없음',
      summary: '현재 즉시 올릴 지원 요청이 없습니다.',
      body: '',
      criticalCount: 0,
      warningCount: 0,
    }
  }
  return {
    title: `에이전트 에스컬레이션 ${escalations.length}건`,
    summary: `긴급 ${criticalCount}건 · 주의 ${warningCount}건`,
    body: escalations.map((item, index) => (
      `${index + 1}. [${item.severity === 'critical' ? '긴급' : '주의'}] ${item.agentName} · ${item.title}\n- 사유: ${item.message}\n- 액션: ${item.actionLabel}`
    )).join('\n\n'),
    criticalCount,
    warningCount,
  }
}

export function buildAdminAgentEscalationBadge(
  item: AdminBoardInboxItem,
  workDate = new Date().toISOString().slice(0, 10),
): AdminAgentEscalationBadge | undefined {
  const escalation = buildAdminAgentEscalations([item], workDate)[0]
  if (!escalation) return undefined

  return {
    label: escalation.severity === 'critical' ? '긴급' : '주의',
    message: escalation.message,
    actionLabel: escalation.actionLabel,
    tone: escalation.severity === 'critical' ? 'danger' : 'warning',
  }
}

export function buildAdminBoardInboxTriagePlan(
  item: AdminBoardInboxItem,
  workDate = new Date().toISOString().slice(0, 10),
): AdminBoardInboxTriagePlan {
  const recommendation = recommendAdminResponseAgent(item, inboxItemToOpportunity(item), workDate)
  const overdue = isBeforeWorkDate(item.requestedDueDate, workDate)
  const dueToday = isSameWorkDate(item.requestedDueDate, workDate)
  const impactHigh = item.dealAmountKrw >= 300_000_000 || item.winProbability >= 60 || item.priority === '높음'
  const rankLabel = rankLabelForInboxItem(item, overdue, dueToday, impactHigh)
  const reasons = [
    overdue ? '회신 지연' : dueToday ? '오늘 회신' : '',
    item.status === '미답변' ? '답변 필요' : item.status === '확인대기' ? '파트너 확인 대기' : item.status,
    impactHigh ? '수주 영향 높음' : '',
    item.bidStatus === '입찰 전' ? '입찰 전' : '',
  ].filter(Boolean)

  return {
    agentName: recommendation.agentName,
    rankLabel,
    tone: toneForRank(rankLabel),
    nextAction: nextActionForInboxStatus(item.status),
    reason: reasons.join(' · '),
    checklistPreview: recommendation.checklist.slice(0, 2),
  }
}

export function buildAdminSupportRequestStatusPlan(
  parent: Partial<SupportRequestStatusParent>,
  opportunity: ResponseAgentOpportunity,
): AdminSupportRequestStatusPlan {
  const agent = recommendAdminResponseAgent(parent, opportunity)
  const currentStatus = parent.supportStatus ?? '접수'
  const recommendedStatus = recommendedStatusForSupportRequest(currentStatus)
  const actionLabel = actionLabelForSupportStatus(currentStatus, recommendedStatus)
  const tone = currentStatus === '보류' ? 'warning' : currentStatus === '답변완료' ? 'muted' : agent.tone

  return {
    recommendedStatus,
    actionLabel,
    tone,
    internalNote: [
      `[${agent.agentName}] ${actionLabel}`,
      `권장 상태: ${recommendedStatus}`,
      parent.title ? `대상 요청: ${parent.title}` : '',
      agent.handoffNote,
      `확인 필요: ${agent.checklist.join(', ')}`,
    ].filter(Boolean).join('\n'),
  }
}

export function buildAdminAgentActionLog(
  boardItems: BoardItemRecord[],
  opportunity: ResponseAgentOpportunity,
): AdminAgentActionLogItem[] {
  return boardItems
    .filter((item) => item.type === 'support_request')
    .map((request) => {
      const relatedItems = boardItems.filter((item) => item.parentBoardItemId === request.id)
      const responseCount = relatedItems.filter((item) => item.type === 'admin_response').length
      const internalNoteCount = relatedItems.filter((item) => item.type === 'internal_note').length
      const statusPlan = buildAdminSupportRequestStatusPlan(request, opportunity)
      const agent = recommendAdminResponseAgent(request, opportunity)

      return {
        boardItemId: request.id,
        agentName: agent.agentName,
        requestTitle: request.title,
        supportStatus: request.supportStatus ?? '접수',
        responseCount,
        internalNoteCount,
        nextAction: statusPlan.actionLabel,
        latestAt: latestUpdatedAt([request, ...relatedItems]),
        tone: statusPlan.tone,
      }
    })
    .sort((left, right) => Date.parse(right.latestAt) - Date.parse(left.latestAt))
}

export function buildAdminResponseQualityCheck(
  parent: Partial<ResponseAgentParent> | undefined,
  opportunity: ResponseAgentOpportunity,
  responseBody: string,
): AdminResponseQualityCheck {
  const agent = recommendAdminResponseAgent(parent, opportunity)
  const normalizedBody = normalizeKoreanText(responseBody)
  const coveredItems = agent.checklist.filter((item) => normalizedBody.includes(normalizeKoreanText(item)))
  const missingItems = agent.checklist.filter((item) => !coveredItems.includes(item))
  const score = agent.checklist.length ? Math.round((coveredItems.length / agent.checklist.length) * 100) : 100
  return {
    agentName: agent.agentName,
    score,
    coveredItems,
    missingItems,
    tone: missingItems.length === 0 ? 'info' : coveredItems.length === 0 ? 'danger' : 'warning',
    summary: missingItems.length === 0
      ? '필수 항목 반영 완료'
      : `${missingItems.length}개 보완 필요`,
  }
}

export function buildAdminResponseQualityPatch(
  parent: Partial<ResponseAgentParent> | undefined,
  opportunity: ResponseAgentOpportunity,
  responseBody: string,
) {
  const check = buildAdminResponseQualityCheck(parent, opportunity, responseBody)
  if (!check.missingItems.length) return ''
  return [
    '[보완 안내]',
    ...check.missingItems.map((item) => `- ${item}: 확인 후 추가로 안내드리겠습니다.`),
  ].join('\n')
}

export function buildAdminBoardResponseCommand(
  parent: Partial<ResponseAgentParent & SupportRequestStatusParent> | undefined,
  opportunity: ResponseAgentOpportunity,
  responseBody: string,
  workDate = new Date().toISOString().slice(0, 10),
  state: { responseCount?: number; acknowledged?: boolean } = {},
): AdminBoardResponseCommand {
  const agent = recommendAdminResponseAgent(parent, opportunity, workDate)
  const qualityCheck = buildAdminResponseQualityCheck(parent, opportunity, responseBody)
  const statusPlan = buildAdminSupportRequestStatusPlan(parent ?? {}, opportunity)
  const currentStatus = parent?.supportStatus ?? '접수'
  const hasPartnerAnswer = (state.responseCount ?? 0) > 0
  const waitingForPartnerAck = currentStatus === '답변완료' && hasPartnerAnswer && state.acknowledged !== true

  if (waitingForPartnerAck) {
    return {
      stageLabel: '확인 대기',
      primaryButtonLabel: '파트너 확인 요청',
      recommendedVisibility: 'partner_visible',
      recommendedStatus: '답변완료',
      inputPrompt: '파트너 확인 여부와 고객에게 추가 전달할 내용이 있는지만 남기세요.',
      operatorHint: `${agent.agentName} 기준으로 이미 답변된 요청입니다. 새 답변보다 확인 요청과 종결 기록을 우선합니다.`,
      suggestedBody: [
        '이전 THEKIE 답변 확인 부탁드립니다.',
        '확인 완료 후 파트너 앱에서 확인 처리를 눌러주시면 내부 대응을 종결하겠습니다.',
        '추가로 고객에게 전달할 내용이나 현장 변동사항이 있으면 이 보드에 이어서 남겨주세요.',
      ].join('\n'),
      warningItems: qualityCheck.missingItems,
      tone: 'warning',
    }
  }

  if (currentStatus === '보류') {
    return {
      stageLabel: '보류 점검',
      primaryButtonLabel: '보류 사유 기록',
      recommendedVisibility: 'admin_internal',
      recommendedStatus: statusPlan.recommendedStatus,
      inputPrompt: '왜 보류인지, 다시 열 조건은 무엇인지 내부 메모로 남기세요.',
      operatorHint: `${agent.agentName} 요청이 보류 상태입니다. 파트너에게 보낼 답변보다 내부 사유 정리가 먼저입니다.`,
      suggestedBody: [
        '[보류 사유]',
        '현재 보류 중인 이유와 다시 검토할 조건을 내부 기록으로 남겨주세요.',
      ].join('\n'),
      warningItems: qualityCheck.missingItems,
      tone: 'warning',
    }
  }

  if (currentStatus === '답변완료' || state.acknowledged === true) {
    return {
      stageLabel: '종결 확인',
      primaryButtonLabel: '종결 메모 확인',
      recommendedVisibility: 'admin_internal',
      recommendedStatus: '답변완료',
      inputPrompt: '파트너 확인 및 후속 영업 액션이 끝났는지만 확인하세요.',
      operatorHint: `${agent.agentName} 요청은 종결 단계입니다. 필요 시 내부 기록만 보강합니다.`,
      suggestedBody: [
        '[종결 확인]',
        '파트너 확인, 후속 영업 액션, 추가 요청 여부를 확인했습니다.',
      ].join('\n'),
      warningItems: qualityCheck.missingItems,
      tone: 'muted',
    }
  }

  return {
    stageLabel: '답변 작성',
    primaryButtonLabel: '파트너 답변 등록',
    recommendedVisibility: 'partner_visible',
    recommendedStatus: statusPlan.recommendedStatus,
    inputPrompt: qualityCheck.missingItems.length
      ? `파트너에게 보낼 답변에 부족자료(${qualityCheck.missingItems.join(', ')}) 확보 방법을 같이 적으세요.`
      : '파트너에게 그대로 보여줄 답변을 작성하세요.',
    operatorHint: `${agent.agentName} · ${agent.slaLabel} · ${agent.checklist.join(', ')}`,
    suggestedBody: [
      `${parent?.title ? `${parent.title} 관련해 안내드립니다.` : '요청 주신 내용 관련해 안내드립니다.'}`,
      '',
      '현재 확인된 내용:',
      ...qualityCheck.coveredItems.map((item) => `- ${item}: 확인했습니다.`),
      '',
      qualityCheck.missingItems.length ? '추가로 필요한 자료:' : '다음 단계:',
      ...(qualityCheck.missingItems.length
        ? qualityCheck.missingItems.map((item) => `- ${item}: 확보 후 이어서 검토하겠습니다.`)
        : ['- 파트너 확인 후 고객 안내/영업 진행 상태를 보드에 남겨주세요.']),
    ].join('\n'),
    warningItems: qualityCheck.missingItems,
    tone: agent.tone,
  }
}

export function filterAdminBoardInboxItemsByAgent(items: AdminBoardInboxItem[], agentName: string) {
  if (agentName === '전체') return items
  return items.filter((item) => recommendAdminResponseAgent(item, inboxItemToOpportunity(item)).agentName === agentName)
}

export function buildAdminAgentHandoffNote(recommendation: AdminResponseAgentRecommendation) {
  return [
    `[${recommendation.agentName}] ${recommendation.slaLabel}`,
    `목표: ${recommendation.responseGoal}`,
    recommendation.handoffNote,
    `확인 필요: ${recommendation.checklist.join(', ')}`,
  ].join('\n')
}

function inboxItemToOpportunity(item: AdminBoardInboxItem): ResponseAgentOpportunity {
  return {
    localGovernment: item.localGovernment,
    ownerDepartment: item.ownerDepartment,
    procurementChannel: item.bidStatus === '수의 검토' ? '수의/직접' : '조달청',
    bidStatus: item.bidStatus,
    expectedCloseDate: item.expectedCloseDate,
    dealAmountKrw: item.dealAmountKrw,
    winProbability: item.winProbability,
    budgetRange: '확인 필요',
    ministry: '기타',
    certificationType: '해당없음',
  }
}

function checklistForRequest(requestType: ResponseAgentParent['requestType']) {
  if (requestType === '제안서 방향') return ['발주처 의사결정 기준', '핵심 제안 메시지', '사례/제도 근거']
  return agentProfileForRequest(requestType).checklist
}

function agentProfileForRequest(requestType: ResponseAgentParent['requestType']) {
  return adminAgentProfiles.find((profile) => requestType !== undefined && profile.triggers.includes(requestType)) ?? adminAgentProfiles.at(-1)!
}

function buildSlaLabel(requestedDueDate: string | undefined, workDate: string) {
  if (!requestedDueDate) return '회신일 협의'
  const due = Date.parse(requestedDueDate)
  const today = Date.parse(workDate)
  if (!Number.isFinite(due) || !Number.isFinite(today)) return '회신일 협의'
  if (due < today) return '회신 지연'
  if (due === today) return '오늘 회신'
  return `회신 ${requestedDueDate}`
}

function formatKrwShort(value: number) {
  if (value >= 100_000_000) {
    const eok = value / 100_000_000
    return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`
  }
  if (value >= 10_000) return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`
  return `${value.toLocaleString('ko-KR')}원`
}

function nextActionForInboxStatus(status: AdminBoardInboxItem['status']) {
  if (status === '미답변') return '답변 초안 작성'
  if (status === '확인대기') return '파트너 확인 요청'
  if (status === '보류') return '보류 사유 점검'
  return '종결 기록 확인'
}

function recommendedStatusForSupportRequest(status: SupportRequestStatus): SupportRequestStatus {
  if (status === '접수') return '답변중'
  if (status === '답변중') return '답변완료'
  return status
}

function actionLabelForSupportStatus(currentStatus: SupportRequestStatus, recommendedStatus: SupportRequestStatus) {
  if (currentStatus === '보류') return '보류 사유 재점검'
  if (currentStatus === '답변완료') return '종결 메모 확인'
  return `${recommendedStatus}${recommendedStatus.endsWith('중') ? '으로' : '로'} 전환`
}

function operationRiskLabel(workload: AdminResponseAgentWorkload): AdminAgentOperationReport['riskLabel'] {
  if (workload.urgentCount > 0 || workload.unansweredCount >= 2) return '긴급'
  if (workload.unansweredCount > 0 || workload.waitingCount > 0) return '주의'
  if (workload.heldCount > 0) return '대기'
  return '정상'
}

function operationTone(workload: AdminResponseAgentWorkload): AdminAgentOperationReport['tone'] {
  const riskLabel = operationRiskLabel(workload)
  if (riskLabel === '긴급') return 'danger'
  if (riskLabel === '주의') return 'warning'
  if (riskLabel === '대기') return 'muted'
  return 'info'
}

function operationActionLabel(workload: AdminResponseAgentWorkload) {
  if (workload.urgentCount > 0 && workload.unansweredCount > 0) return '지연 미답변 먼저 처리'
  if (workload.unansweredCount > 0) return '미답변 초안 작성'
  if (workload.waitingCount > 0) return '파트너 확인 요청'
  if (workload.heldCount > 0) return '보류 사유 재점검'
  return '정상 운영'
}

function operationSummary(workload: AdminResponseAgentWorkload) {
  const parts = [`열린 업무 ${workload.openCount}건`]
  if (workload.urgentCount > 0) parts.push(`긴급 ${workload.urgentCount}건`)
  if (workload.unansweredCount > 0) parts.push(`미답변 ${workload.unansweredCount}건`)
  if (workload.waitingCount > 0) parts.push(`확인대기 ${workload.waitingCount}건`)
  if (workload.heldCount > 0) parts.push(`보류 ${workload.heldCount}건`)
  return parts.join(' · ')
}

function severityWeight(severity: AdminAgentEscalation['severity']) {
  return severity === 'critical' ? 0 : 1
}

function rankLabelForInboxItem(
  item: AdminBoardInboxItem,
  overdue: boolean,
  dueToday: boolean,
  impactHigh: boolean,
): AdminBoardInboxTriagePlan['rankLabel'] {
  if (item.status === '확인완료') return '완료'
  if (item.status === '확인대기' || item.status === '보류') return '대기'
  if (overdue || (item.status === '미답변' && impactHigh)) return '긴급'
  if (dueToday || item.priority === '높음') return '우선'
  return '일반'
}

function toneForRank(rankLabel: AdminBoardInboxTriagePlan['rankLabel']): AdminBoardInboxTriagePlan['tone'] {
  if (rankLabel === '긴급') return 'danger'
  if (rankLabel === '우선') return 'warning'
  if (rankLabel === '대기' || rankLabel === '완료') return 'muted'
  return 'info'
}

function isBeforeWorkDate(value: string | undefined, workDate: string) {
  if (!value) return false
  const target = Date.parse(value)
  const today = Date.parse(workDate)
  return Number.isFinite(target) && Number.isFinite(today) && target < today
}

function isSameWorkDate(value: string | undefined, workDate: string) {
  if (!value) return false
  const target = Date.parse(value)
  const today = Date.parse(workDate)
  return Number.isFinite(target) && Number.isFinite(today) && target === today
}

function latestUpdatedAt(items: BoardItemRecord[]) {
  return items.reduce((latest, item) => (
    Date.parse(item.updatedAt) > Date.parse(latest) ? item.updatedAt : latest
  ), items[0]?.updatedAt ?? '')
}

function normalizeKoreanText(value: string) {
  return value.replace(/\s|\/|·|,|\.|\(|\)|-/g, '').toLowerCase()
}
