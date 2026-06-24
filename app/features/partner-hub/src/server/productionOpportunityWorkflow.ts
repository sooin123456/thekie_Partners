import type { Memo } from '../types/domain'
import { createMemoDraft } from '../services/partnerWorkflow'
import { assertAdmin, assertPartner, findPartner } from './productionAccess'
import { findMemo, findMemoOwner } from './productionMemoWorkflow'
import type {
  AdminBoardInboxItem,
  BoardItemRecord,
  BoardItemVisibility,
  OpportunityRecord,
  PartnerOpportunityBoardSummary,
  ProductionRuntime,
  ProgressResultStatus,
  RuntimeSession,
  SupportRequestStatus,
  SupportRequestType,
} from './productionTypes'
import {
  compareAdminBoardInboxItems,
  createAdminBoardInboxItem,
} from './productionBoardInboxUtils'
import { appendBoardItem } from './productionBoardItemWriter'
import { appendEmailOutboxItem } from './productionEmailOutboxWriter'
import { createPartnerOpportunityBoardSummary } from './productionBoardSummaryUtils'
import { createOpportunityFromMemoDraft, type OpportunityCreateInput } from './productionOpportunityCreateUtils'
import { applyProgressResultToOpportunity, createUpdatedOpportunity } from './productionOpportunityUpdateUtils'
import {
  businessToday,
  clampMoney,
  clampProbability,
  nextId,
  normalizeChips,
  parseSupportRequestType,
  requireBody,
  requireTitle,
} from './productionWorkflowUtils'

type OpportunityInput = OpportunityCreateInput

type AdminOpportunityInput = OpportunityInput & {
  partnerId: number
  title: string
  sourceBody?: string
}

export function convertMemoToOpportunityForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  memoId: number,
  input: OpportunityInput,
): { opportunity: OpportunityRecord; created: boolean } {
  assertAdmin(session)
  const memo = findMemo(runtime, memoId)
  if (!memo.shared) {
    throw new Error('공유된 메모만 영업기회로 전환할 수 있습니다.')
  }

  const existing = runtime.opportunities.find((item) => item.sourceMemoId === memoId)
  if (existing) {
    return { opportunity: existing, created: false }
  }
  const partner = findMemoOwner(runtime, memo)

  const opportunity = createOpportunityFromMemoDraft({
    id: nextId(runtime.opportunities),
    memo,
    partner,
    session,
    input,
  })

  runtime.opportunities.push(opportunity)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'opportunity.converted_from_memo',
    targetType: 'opportunity',
    targetId: opportunity.id,
    metadata: { sourceMemoId: memo.id, priority: opportunity.priority, stage: opportunity.stage },
  })

  return { opportunity, created: true }
}

export function createOpportunityForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  input: AdminOpportunityInput,
): OpportunityRecord {
  assertAdmin(session)
  const partner = findPartner(runtime, input.partnerId)
  const title = input.title.trim()
  if (!title) throw new Error('영업기회 제목을 입력해주세요.')

  const sourceBody = input.sourceBody?.trim() || `${title}. ${input.localGovernment ?? ''} ${input.ownerDepartment ?? ''} ${input.contactPerson ?? ''}`.trim()
  const draft = createMemoDraft(sourceBody)
  const memo: Memo = {
    ...draft,
    id: nextId(runtime.memos),
    title,
    partnerId: partner.id,
    partner: partner.partnerName,
    partnerType: partner.partnerType,
    status: '접수됨',
    shared: true,
    sharedAt: '방금',
    changed: '방금 관리자 등록',
    aiSummary: `관리자 등록 영업기회: ${title}`,
    versions: [
      ...draft.versions,
      {
        version: draft.versions.length + 1,
        event: 'shared',
        actor: 'THEKIE 운영팀',
        at: '방금',
        body: sourceBody,
        aiSummary: `관리자 등록 영업기회: ${title}`,
      },
    ],
  }

  runtime.memos.push(memo)
  const { opportunity } = convertMemoToOpportunityForAdmin(runtime, session, memo.id, input)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'opportunity.created_by_admin',
    targetType: 'opportunity',
    targetId: opportunity.id,
    metadata: { partnerId: partner.id, sourceMemoId: memo.id },
  })

  return opportunity
}

export function listOpportunitiesForAdmin(runtime: ProductionRuntime, session: RuntimeSession): OpportunityRecord[] {
  assertAdmin(session)
  return [...runtime.opportunities].reverse()
}

export function listOpportunitiesForPartner(runtime: ProductionRuntime, session: RuntimeSession): OpportunityRecord[] {
  assertPartner(session)
  return runtime.opportunities.filter((opportunity) => opportunity.assignedPartnerIds.includes(session.partnerId)).slice().reverse()
}

export function getOpportunityForPartner(runtime: ProductionRuntime, session: RuntimeSession, opportunityId: number): OpportunityRecord {
  assertPartner(session)
  return findAssignedOpportunityForPartner(runtime, session.partnerId, opportunityId)
}

export function listBoardItemsForOpportunity(runtime: ProductionRuntime, session: RuntimeSession, opportunityId: number): BoardItemRecord[] {
  const opportunity = findOpportunity(runtime, opportunityId)
  let partnerId: number | undefined
  if (session.role !== 'admin') {
    assertPartner(session)
    partnerId = session.partnerId
    findAssignedOpportunityForPartner(runtime, session.partnerId, opportunity.id)
  }
  const visibleItems = runtime.boardItems.filter((item) => {
    if (item.opportunityId !== opportunity.id) return false
    if (session.role === 'admin') return true
    if (item.visibility !== 'partner_visible') return false
    return item.partnerId === undefined || item.partnerId === partnerId
  })

  return [...visibleItems].sort((left, right) => right.id - left.id)
}

export function listPartnerOpportunityBoardSummariesForSession(runtime: ProductionRuntime, session: RuntimeSession): PartnerOpportunityBoardSummary[] {
  assertPartner(session)
  return listOpportunitiesForPartner(runtime, session).map((opportunity) => {
    const boardItems = listBoardItemsForOpportunity(runtime, session, opportunity.id)
    return createPartnerOpportunityBoardSummary(opportunity, boardItems)
  })
}

export function listAdminBoardInboxForAdmin(runtime: ProductionRuntime, session: RuntimeSession): AdminBoardInboxItem[] {
  assertAdmin(session)
  return runtime.boardItems
    .filter((item) => item.type === 'support_request')
    .map((item) => toAdminBoardInboxItem(runtime, item))
    .sort(compareAdminBoardInboxItems)
}

export function createSalesMemoBoardItemForSession(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  input: { body: string; chips?: string[]; title?: string },
): BoardItemRecord {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  findAssignedOpportunityForPartner(runtime, session.partnerId, opportunityId)
  const body = requireBody(input.body)
  const title = input.title?.trim() || '영업 메모'

  return appendBoardItem(runtime, session, {
    opportunityId,
    partnerId: partner.id,
    partnerName: partner.partnerName,
    type: 'sales_memo',
    visibility: 'partner_visible',
    title,
    body,
    chips: normalizeChips(input.chips),
  })
}

export function createSupportRequestBoardItemForSession(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  input: { title: string; body: string; requestType?: SupportRequestType; requestedDueDate?: string },
): BoardItemRecord {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  const opportunity = findAssignedOpportunityForPartner(runtime, session.partnerId, opportunityId)
  const title = requireTitle(input.title)
  const body = requireBody(input.body)

  const boardItem = appendBoardItem(runtime, session, {
    opportunityId,
    partnerId: partner.id,
    partnerName: partner.partnerName,
    type: 'support_request',
    visibility: 'partner_visible',
    title,
    body,
    chips: [],
    requestType: parseSupportRequestType(input.requestType),
    requestedDueDate: input.requestedDueDate?.trim() || undefined,
    supportStatus: '접수',
  })
  appendEmailOutboxItem(runtime, {
    to: runtime.adminSession.email,
    template: 'board.support_requested',
    subject: '[THEKIE] 파트너 보드 지원 요청이 접수되었습니다',
    payload: {
      opportunityId: opportunity.id,
      boardItemId: boardItem.id,
      partnerName: partner.partnerName,
      title: boardItem.title,
    },
  })

  return boardItem
}

export function createProgressResultBoardItemForSession(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string },
): BoardItemRecord {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  const opportunity = findAssignedOpportunityForPartner(runtime, session.partnerId, opportunityId)
  const body = requireBody(input.body)
  const amountKrw = input.amountKrw === undefined ? undefined : clampMoney(input.amountKrw)
  const winProbability = input.winProbability === undefined ? undefined : clampProbability(input.winProbability)
  const expectedCloseDate = input.expectedCloseDate?.trim() || undefined
  const updatedOpportunity = applyProgressResultToOpportunity(opportunity, input)

  runtime.opportunities = runtime.opportunities.map((item) => (item.id === opportunityId ? updatedOpportunity : item))

  return appendBoardItem(runtime, session, {
    opportunityId,
    partnerId: partner.id,
    partnerName: partner.partnerName,
    type: 'progress_result',
    visibility: 'partner_visible',
    title: `진행 결과: ${input.resultStatus}`,
    body,
    chips: [],
    resultStatus: input.resultStatus,
    amountKrw,
    expectedCloseDate,
    winProbability,
  })
}

export function createAdminResponseBoardItemForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility },
): BoardItemRecord {
  assertAdmin(session)
  const opportunity = findOpportunity(runtime, opportunityId)
  const parent = input.parentBoardItemId === undefined ? undefined : findBoardItem(runtime, input.parentBoardItemId)
  if (parent && parent.opportunityId !== opportunity.id) throw new Error('같은 영업기회의 게시글에만 답변할 수 있습니다.')
  const body = requireBody(input.body)
  const targetPartner = findPartner(runtime, parent?.partnerId ?? opportunity.assignedPartnerIds[0])

  const boardItem = appendBoardItem(runtime, session, {
    opportunityId,
    partnerId: targetPartner.id,
    partnerName: parent?.partnerName ?? targetPartner.partnerName,
    type: 'admin_response',
    visibility: input.visibility ?? 'partner_visible',
    title: 'THEKIE 답변',
    body,
    chips: [],
    parentBoardItemId: parent?.id,
  })
  if (parent?.type === 'support_request' && parent.supportStatus !== '답변완료' && parent.supportStatus !== '보류') {
    runtime.boardItems = runtime.boardItems.map((item) => (
      item.id === parent.id
        ? { ...item, supportStatus: '답변중', updatedAt: businessToday }
        : item
    ))
  }
  if (boardItem.visibility === 'partner_visible') {
    appendEmailOutboxItem(runtime, {
      to: targetPartner.email,
      template: 'board.admin_responded',
      subject: '[THEKIE] 지원 요청에 답변이 등록되었습니다',
      payload: {
        opportunityId: opportunity.id,
        boardItemId: boardItem.id,
        parentBoardItemId: parent?.id ?? 0,
        title: opportunity.title,
      },
    })
  }

  return boardItem
}

export function acknowledgeAdminResponseForSession(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  boardItemId: number,
): BoardItemRecord {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  findAssignedOpportunityForPartner(runtime, session.partnerId, opportunityId)
  const adminResponse = findBoardItem(runtime, boardItemId)
  if (adminResponse.opportunityId !== opportunityId) throw new Error('같은 영업기회의 답변만 확인할 수 있습니다.')
  if (adminResponse.type !== 'admin_response') throw new Error('THEKIE 답변만 확인 처리할 수 있습니다.')
  if (adminResponse.visibility !== 'partner_visible') throw new Error('파트너에게 공개된 답변만 확인 처리할 수 있습니다.')
  if (adminResponse.partnerId !== undefined && adminResponse.partnerId !== partner.id) throw new Error('배정된 파트너 답변만 확인할 수 있습니다.')

  const existingAck = runtime.boardItems.find((item) => (
    item.opportunityId === opportunityId
    && item.type === 'status_change'
    && item.parentBoardItemId === adminResponse.id
    && item.partnerId === partner.id
    && item.title === 'THEKIE 답변 확인'
  ))
  completeParentSupportRequestAfterAck(runtime, adminResponse)
  if (existingAck) return existingAck

  const boardItem = appendBoardItem(runtime, session, {
    opportunityId,
    partnerId: partner.id,
    partnerName: partner.partnerName,
    type: 'status_change',
    visibility: 'partner_visible',
    title: 'THEKIE 답변 확인',
    body: `${partner.partnerName} 파트너가 THEKIE 답변을 확인했습니다.`,
    chips: ['확인 완료'],
    parentBoardItemId: adminResponse.id,
  })
  appendEmailOutboxItem(runtime, {
    to: runtime.adminSession.email,
    template: 'board.partner_acknowledged',
    subject: '[THEKIE] 파트너가 답변을 확인했습니다',
    payload: {
      opportunityId,
      boardItemId: boardItem.id,
      adminResponseId: adminResponse.id,
      partnerName: partner.partnerName,
    },
  })

  return boardItem
}

export function changeSupportRequestStatusForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  boardItemId: number,
  status: SupportRequestStatus,
  internalNote?: string,
): BoardItemRecord {
  assertAdmin(session)
  const boardItem = findBoardItem(runtime, boardItemId)
  if (boardItem.type !== 'support_request') throw new Error('지원 요청 게시글만 상태를 변경할 수 있습니다.')
  const updated: BoardItemRecord = {
    ...boardItem,
    supportStatus: status,
    updatedAt: '방금',
  }

  runtime.boardItems = runtime.boardItems.map((item) => (item.id === boardItemId ? updated : item))

  const note = internalNote?.trim()
  if (note) {
    appendBoardItem(runtime, session, {
      opportunityId: boardItem.opportunityId,
      partnerId: boardItem.partnerId,
      partnerName: boardItem.partnerName,
      type: 'internal_note',
      visibility: 'admin_internal',
      title: '지원 요청 내부 메모',
      body: note,
      chips: [],
      parentBoardItemId: boardItem.id,
    })
  }

  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'board_item.support_status_changed',
    targetType: 'board_item',
    targetId: boardItemId,
    metadata: { status },
  })

  return updated
}

export function updateOpportunityForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  opportunityId: number,
  input: Partial<Pick<OpportunityRecord, 'stage'>> & OpportunityInput,
): OpportunityRecord {
  assertAdmin(session)
  const opportunity = runtime.opportunities.find((item) => item.id === opportunityId)
  if (!opportunity) throw new Error('영업기회를 찾을 수 없습니다.')

  const updated = createUpdatedOpportunity(opportunity, input)

  runtime.opportunities = runtime.opportunities.map((item) => (item.id === opportunityId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'opportunity.updated',
    targetType: 'opportunity',
    targetId: opportunityId,
    metadata: {
      stage: updated.stage,
      priority: updated.priority,
    },
  })

  return updated
}

function completeParentSupportRequestAfterAck(runtime: ProductionRuntime, adminResponse: BoardItemRecord) {
  if (adminResponse.parentBoardItemId === undefined) return
  const parent = runtime.boardItems.find((item) => item.id === adminResponse.parentBoardItemId)
  if (!parent || parent.type !== 'support_request' || parent.supportStatus === '보류') return
  runtime.boardItems = runtime.boardItems.map((item) => (
    item.id === parent.id
      ? { ...item, supportStatus: '답변완료', updatedAt: businessToday }
      : item
  ))
}

export function findOpportunity(runtime: ProductionRuntime, opportunityId: number) {
  const opportunity = runtime.opportunities.find((item) => item.id === opportunityId)
  if (!opportunity) throw new Error('영업기회를 찾을 수 없습니다.')
  return opportunity
}

function findAssignedOpportunityForPartner(runtime: ProductionRuntime, partnerId: number, opportunityId: number) {
  const opportunity = findOpportunity(runtime, opportunityId)
  if (!opportunity.assignedPartnerIds.includes(partnerId)) {
    throw new Error('배정된 영업기회만 조회할 수 있습니다.')
  }
  return opportunity
}

function findBoardItem(runtime: ProductionRuntime, boardItemId: number) {
  const boardItem = runtime.boardItems.find((item) => item.id === boardItemId)
  if (!boardItem) throw new Error('게시글을 찾을 수 없습니다.')
  return boardItem
}

function toAdminBoardInboxItem(runtime: ProductionRuntime, supportRequest: BoardItemRecord): AdminBoardInboxItem {
  const opportunity = findOpportunity(runtime, supportRequest.opportunityId)
  const partner = supportRequest.partnerId === undefined ? undefined : findPartner(runtime, supportRequest.partnerId)
  return createAdminBoardInboxItem({
    supportRequest,
    opportunity,
    partner,
    boardItems: runtime.boardItems,
  })
}
