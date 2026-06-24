import type { Comment, Memo, MemoStatus } from '../types/domain'
import { createMemoDraft, shareMemoWithThekie, updateMemoStatus } from '../services/partnerWorkflow'
import { assertAdmin, assertKnownSession, assertPartner, findPartner } from './productionAccess'
import { appendEmailOutboxItem } from './productionEmailOutboxWriter'
import type { InternalMemoNote, PartnerRequestRecord, ProductionRuntime, RuntimeSession } from './productionTypes'
import { nextId, parsePartnerRequestKind } from './productionWorkflowUtils'

type PartnerRequestInput = Pick<PartnerRequestRecord, 'kind' | 'title' | 'body'> & Partial<Pick<PartnerRequestRecord, 'customerName'>>

export function createPartnerRequestForSession(runtime: ProductionRuntime, session: RuntimeSession, input: PartnerRequestInput): PartnerRequestRecord {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  const kind = parsePartnerRequestKind(input.kind)
  const title = input.title.trim() || `${kind} 요청`
  const body = input.body.trim()
  if (!body) throw new Error('문의 내용을 입력해주세요.')

  const memo = createMemoForSession(runtime, session, `[${kind}] ${title}\n${body}`)
  const sharedMemo = shareMemoForReview(runtime, session, memo.id)
  const request: PartnerRequestRecord = {
    id: nextId(runtime.partnerRequests),
    partnerId: partner.id,
    partnerName: partner.partnerName,
    partnerType: partner.partnerType,
    kind,
    title,
    body,
    customerName: input.customerName?.trim() || undefined,
    status: '접수됨',
    sourceMemoId: sharedMemo.id,
    createdAt: '방금',
  }

  runtime.partnerRequests.push(request)
  appendEmailOutboxItem(runtime, {
    to: runtime.adminSession.email,
    template: 'partner.request_submitted',
    subject: '[THEKIE] 파트너 문의가 접수되었습니다',
    payload: {
      requestId: request.id,
      memoId: sharedMemo.id,
      kind: request.kind,
      partnerName: request.partnerName,
      title: request.title,
    },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner_request.created',
    targetType: 'partner_request',
    targetId: request.id,
    metadata: { kind: request.kind, sourceMemoId: request.sourceMemoId },
  })

  return request
}

export function listPartnerRequestsForAdmin(runtime: ProductionRuntime, session: RuntimeSession): PartnerRequestRecord[] {
  assertAdmin(session)
  return [...runtime.partnerRequests].reverse()
}

export function createMemoForSession(runtime: ProductionRuntime, session: RuntimeSession, body: string): Memo {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  const memo = {
    ...createMemoDraft(body),
    id: nextId(runtime.memos),
    partnerId: partner.id,
    partner: partner.partnerName,
    partnerType: partner.partnerType,
  }

  runtime.memos.push(memo)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.created',
    targetType: 'memo',
    targetId: memo.id,
    metadata: { shared: false },
  })

  return memo
}

export function updateMemoForSession(runtime: ProductionRuntime, session: RuntimeSession, memoId: number, body: string): Memo {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)
  const memo = findMemoForPartner(runtime, memoId, partner.id)

  const draft = createMemoDraft(body)
  const updated: Memo = {
    ...memo,
    title: draft.title,
    body: draft.body,
    originalBody: draft.originalBody,
    aiSummary: draft.aiSummary,
    tags: draft.tags,
    changed: '방금',
    versions: [
      ...memo.versions,
      {
        version: memo.versions.length + 1,
        event: 'edited',
        actor: partner.partnerName,
        at: '방금',
        body: draft.originalBody ?? draft.body,
        aiSummary: draft.aiSummary ?? '',
      },
    ],
  }

  replaceMemo(runtime, updated)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.updated',
    targetType: 'memo',
    targetId: memoId,
    metadata: {
      shared: updated.shared,
      version: updated.versions.length,
    },
  })

  return updated
}

export function shareMemoForReview(runtime: ProductionRuntime, session: RuntimeSession, memoId: number): Memo {
  assertPartner(session)
  const memo = findMemoForPartner(runtime, memoId, session.partnerId)
  const result = shareMemoWithThekie(memo, '요약 후 관리자 검토함에 접수되었습니다.')
  replaceMemo(runtime, result.memo)
  appendEmailOutboxItem(runtime, {
    to: session.email,
    template: 'memo.shared',
    subject: '[THEKIE] 공유 메모가 접수되었습니다',
    payload: { memoId, title: memo.title },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.shared',
    targetType: 'memo',
    targetId: memoId,
    metadata: { status: result.memo.status },
  })

  return result.memo
}

export function changeSharedMemoStatus(runtime: ProductionRuntime, session: RuntimeSession, memoId: number, status: MemoStatus, reason: string): Memo {
  assertAdmin(session)
  const memo = findMemo(runtime, memoId)
  const result = updateMemoStatus(memo, status)
  const partnerComment: Comment = {
    author: 'THEKIE 운영팀',
    role: 'admin',
    time: '방금',
    body: `${status} 상태로 변경되었습니다. 앱에서 다음 안내를 확인해주세요.`,
  }
  const updatedMemo = {
    ...result.memo,
    comments: [...result.memo.comments, partnerComment],
  }

  replaceMemo(runtime, updatedMemo)
  appendEmailOutboxItem(runtime, {
    to: `${memo.partner}@example.com`,
    template: 'memo.status_changed',
    subject: '[THEKIE] 공유 메모 상태가 변경되었습니다',
    payload: { memoId, status },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.status_changed',
    targetType: 'memo',
    targetId: memoId,
    metadata: { status, reason },
  })

  return updatedMemo
}

export function addMemoCommentForSession(runtime: ProductionRuntime, session: RuntimeSession, memoId: number, body: string, internalNote = ''): Memo {
  assertKnownSession(session)
  const memo = session.role === 'partner' ? findMemoForPartner(runtime, memoId, session.partnerId) : findMemo(runtime, memoId)
  const author = session.role === 'admin' ? 'THEKIE 운영팀' : memo.partner
  const comment: Comment = {
    author,
    role: session.role,
    time: '방금',
    body,
  }
  const updatedMemo = {
    ...memo,
    comments: [...memo.comments, comment],
    changed: '방금 댓글',
  }

  replaceMemo(runtime, updatedMemo)
  appendEmailOutboxItem(runtime, {
    to: session.role === 'partner' ? runtime.adminSession.email : `${memo.partner}@example.com`,
    template: 'memo.comment',
    subject: '[THEKIE] 공유 메모 댓글이 등록되었습니다',
    payload: { memoId, role: session.role },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.comment_created',
    targetType: 'memo',
    targetId: memoId,
    metadata: { role: session.role, internalNote },
  })

  return updatedMemo
}

export function createInternalMemoNoteForAdmin(runtime: ProductionRuntime, session: RuntimeSession, memoId: number, body: string): InternalMemoNote {
  assertAdmin(session)
  findMemo(runtime, memoId)
  const trimmedBody = body.trim()
  if (!trimmedBody) throw new Error('내부 메모 내용을 입력해주세요.')

  const note: InternalMemoNote = {
    id: nextId(runtime.internalMemoNotes),
    memoId,
    body: trimmedBody,
    createdBy: session.accountId,
    createdAt: '방금',
  }

  runtime.internalMemoNotes.push(note)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'memo.internal_note_created',
    targetType: 'memo',
    targetId: memoId,
    metadata: { noteId: note.id },
  })

  return note
}

export function listInternalMemoNotesForAdmin(runtime: ProductionRuntime, session: RuntimeSession, memoId: number): InternalMemoNote[] {
  assertAdmin(session)
  findMemo(runtime, memoId)
  return runtime.internalMemoNotes.filter((note) => note.memoId === memoId).reverse()
}

export function findMemo(runtime: ProductionRuntime, memoId: number) {
  const memo = runtime.memos.find((item) => item.id === memoId)
  if (!memo) throw new Error('메모를 찾을 수 없습니다.')
  return memo
}

export function findMemoForPartner(runtime: ProductionRuntime, memoId: number, partnerId: number | undefined) {
  const partner = findPartner(runtime, partnerId)
  const memo = findMemo(runtime, memoId)
  if (memo.partnerId !== undefined) {
    if (memo.partnerId !== partner.id) throw new Error('본인 메모만 사용할 수 있습니다.')
    return memo
  }
  if (memo.partner !== partner.partnerName) throw new Error('본인 메모만 사용할 수 있습니다.')
  return memo
}

export function findMemoOwner(runtime: ProductionRuntime, memo: Memo) {
  if (memo.partnerId !== undefined) return findPartner(runtime, memo.partnerId)
  const partner = runtime.partners.find((item) => item.partnerName === memo.partner)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner
}

export function replaceMemo(runtime: ProductionRuntime, memo: Memo) {
  runtime.memos = runtime.memos.map((item) => (item.id === memo.id ? memo : item))
}
