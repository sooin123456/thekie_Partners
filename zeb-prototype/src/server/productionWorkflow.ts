import type { Comment, MaterialItem, Memo, MemoStatus, NewsItem, PartnerType } from '../types/domain'
import { createMemoDraft, shareMemoWithThekie, updateMemoStatus } from '../services/partnerWorkflow'
import { evaluateZebReview } from './zebReviewEngine'

export type SessionRole = 'partner' | 'admin'

export type RuntimeSession = {
  id: string
  role: SessionRole
  accountId: number
  email: string
  partnerId?: number
}

export type PartnerAccount = {
  id: number
  partnerName: string
  email: string
  password: string
  status: 'approved' | 'pending' | 'blocked'
  partnerType: PartnerType
}

export type AdminPartnerAccount = Omit<PartnerAccount, 'password'>

export type PartnerProfileSummary = AdminPartnerAccount & {
  benefitSummary: string
  recommendedActions: string[]
}

export type AdminAccount = {
  id: number
  email: string
  password: string
  status: 'active' | 'disabled'
  name: string
}

export type EmailOutboxItem = {
  id: number
  to: string
  template: 'memo.shared' | 'memo.status_changed' | 'memo.comment' | 'partner.invited' | 'partner.password_reset' | 'partner.request_submitted' | 'board.support_requested' | 'board.admin_responded' | 'board.partner_acknowledged' | 'provider.preflight'
  subject: string
  payload: Record<string, string | number>
  sendStatus: 'pending' | 'sent' | 'failed'
  attempts: number
  providerMessageId?: string
  lastError?: string
}

export type AuditLogItem = {
  actorId: number
  action: string
  targetType: 'memo' | 'zeb_case' | 'file' | 'session' | 'material' | 'news' | 'email' | 'opportunity' | 'partner' | 'partner_request' | 'board_item'
  targetId: number | string
  metadata: Record<string, string | number | boolean>
}

export type ReviewFile = {
  id: number
  fileName: string
  storageKey: string
  sha256?: string
  extension: string
  byteSize: number
  linkedType: 'memo' | 'zeb_case'
  linkedId: number
  scanStatus: 'queued' | 'clean' | 'blocked'
  extractionStatus: 'pending' | 'processing' | 'confirmed'
}

export type ZebCaseRecord = {
  id: number
  partnerId: number
  sourceMemoId?: number
  address: string
  buildingUse: string
  areaM2: number
  floors: string
  buildingType: string
  primaryDemandKwhM2Year?: number
  primaryProductionKwhM2Year?: number
  hasEnergyManagementSystem: boolean
  energyIndependenceRate: number | null
  confidence: number
  expectedGrade: string
  status: '검토 가능' | '보완 필요' | '검토 불가'
  missing: string[]
  privateCost: string
  privateFormula: string
  meteringRecommendation: string[]
}

export type PartnerZebResult = Pick<ZebCaseRecord, 'id' | 'confidence' | 'expectedGrade' | 'status' | 'missing' | 'energyIndependenceRate'> & {
  disclaimer: string
  nextStepNotice: string
}

export type AdminZebCaseView = ZebCaseRecord & {
  partnerName: string
  files: ReviewFile[]
}

export type OpportunityRecord = {
  id: number
  sourceMemoId: number
  assignedPartnerIds: number[]
  partnerName: string
  partnerType: PartnerType
  title: string
  stage: '상담 예정' | '견적 준비' | '제안 진행' | '계약' | '실패' | '보류'
  priority: '낮음' | '보통' | '높음'
  localGovernment: string
  ownerDepartment: string
  contactPerson: string
  certificationType: '예비인증' | '본인증' | '해당없음'
  budgetRange: string
  procurementChannel: '조달청' | '수의/직접' | '민간' | '기타'
  ministry: '국방부' | '국토부' | '산업부' | '환경부' | '지자체' | '기타'
  bidStatus: '입찰 전' | '입찰 후' | '수의 검토' | '미정'
  registeredAt: string
  daysSinceRegistered: number
  projectStartDate: string
  projectEndDate: string
  expectedCloseDate: string
  dealAmountKrw: number
  winProbability: number
  internalNote: string
  createdBy: number
  createdAt: string
}

export type BoardItemType =
  | 'sales_memo'
  | 'support_request'
  | 'progress_result'
  | 'material_notice'
  | 'status_change'
  | 'admin_response'
  | 'internal_note'

export type BoardItemVisibility = 'partner_visible' | 'admin_internal'
export type SupportRequestStatus = '접수' | '답변중' | '답변완료' | '보류'
export type ProgressResultStatus = '상담중' | '견적제출' | '수주' | '실패' | '보류'
export type SupportRequestType = '자료 요청' | '기술 검토' | '견적 방향' | '제안서 방향' | '동행 미팅' | '기타'

export type BoardItemRecord = {
  id: number
  opportunityId: number
  partnerId?: number
  partnerName?: string
  type: BoardItemType
  visibility: BoardItemVisibility
  title: string
  body: string
  chips: string[]
  requestType?: SupportRequestType
  requestedDueDate?: string
  supportStatus?: SupportRequestStatus
  resultStatus?: ProgressResultStatus
  amountKrw?: number
  expectedCloseDate?: string
  winProbability?: number
  parentBoardItemId?: number
  createdBy: number
  createdByRole: SessionRole
  createdAt: string
  updatedAt: string
}

export type AdminBoardInboxStatus = '미답변' | '확인대기' | '확인완료' | '보류'

export type AdminBoardInboxItem = {
  boardItemId: number
  opportunityId: number
  opportunityTitle: string
  partnerId?: number
  partnerName: string
  partnerType: PartnerType
  title: string
  body: string
  requestType?: SupportRequestType
  supportStatus?: SupportRequestStatus
  status: AdminBoardInboxStatus
  responseCount: number
  acknowledged: boolean
  createdAt: string
  requestedDueDate?: string
  expectedCloseDate: string
  dealAmountKrw: number
  winProbability: number
  priority: OpportunityRecord['priority']
  bidStatus: OpportunityRecord['bidStatus']
  localGovernment: string
  ownerDepartment: string
}

export type PartnerOpportunityBoardSummary = {
  opportunityId: number
  totalCount: number
  supportRequestCount: number
  adminResponseCount: number
  unacknowledgedAdminResponseCount: number
  latestTitle: string
  latestCreatedAt: string
}

export type InternalMemoNote = {
  id: number
  memoId: number
  body: string
  createdBy: number
  createdAt: string
}

export type PartnerRequestKind = '고객 소개' | 'ZEB 검토' | '자료 요청' | '기술 문의' | '지원 요청'

export type PartnerRequestRecord = {
  id: number
  partnerId: number
  partnerName: string
  partnerType: PartnerType
  kind: PartnerRequestKind
  title: string
  body: string
  customerName?: string
  status: '접수됨' | '검토중' | '완료'
  sourceMemoId: number
  createdAt: string
}

export type ProductionRuntime = {
  partners: PartnerAccount[]
  admins: AdminAccount[]
  sessions: RuntimeSession[]
  materials: MaterialItem[]
  news: NewsItem[]
  memos: Memo[]
  internalMemoNotes: InternalMemoNote[]
  partnerRequests: PartnerRequestRecord[]
  opportunities: OpportunityRecord[]
  boardItems: BoardItemRecord[]
  files: ReviewFile[]
  zebCases: ZebCaseRecord[]
  emailOutbox: EmailOutboxItem[]
  auditLogs: AuditLogItem[]
  adminSession: RuntimeSession
}

type LoginResult = {
  ok: boolean
  reason?: string
  session?: RuntimeSession
}

type ReviewFileInput = Pick<ReviewFile, 'fileName' | 'byteSize' | 'linkedType' | 'linkedId'> & Partial<Pick<ReviewFile, 'storageKey' | 'sha256'>>

type ZebCaseInput = Pick<ZebCaseRecord, 'address' | 'buildingUse' | 'areaM2' | 'floors' | 'buildingType'> & Partial<Pick<ZebCaseRecord, 'primaryDemandKwhM2Year' | 'primaryProductionKwhM2Year' | 'hasEnergyManagementSystem'>>
type AdminMemoZebInput = Partial<Pick<ZebCaseRecord, 'address' | 'buildingUse' | 'areaM2' | 'floors' | 'buildingType' | 'primaryDemandKwhM2Year' | 'primaryProductionKwhM2Year' | 'hasEnergyManagementSystem'>>

const allowedExtensions = new Set(['pdf', 'png', 'jpg', 'jpeg', 'xlsx', 'xls', 'docx', 'hwp'])
const maxFileSize = 30 * 1024 * 1024
const partnerZebDisclaimer = '입력자료 기반 예비 검토 결과이며, 최종 인증 판단이 아닙니다.'
const partnerZebNextStepNotice = 'THEKIE 검토 후 확정 결과와 보완자료 요청을 안내합니다.'
const businessToday = '2026-06-23'

export function createProductionRuntime(): ProductionRuntime {
  return {
    partners: [
      {
        id: 1,
        partnerName: '그린컨설팅',
        email: 'partner@greenc.co.kr',
        password: 'thekie-partner',
        status: 'approved',
        partnerType: '영업 파트너',
      },
      {
        id: 2,
        partnerName: '승인대기 파트너',
        email: 'pending@partner.co.kr',
        password: 'thekie-partner',
        status: 'pending',
        partnerType: '영업 파트너',
      },
    ],
    admins: [
      {
        id: 999,
        email: 'admin@thekie.co.kr',
        password: 'thekie-admin',
        status: 'active',
        name: 'THEKIE 운영팀',
      },
      {
        id: 1000,
        email: 'disabled.admin@thekie.co.kr',
        password: 'thekie-admin',
        status: 'disabled',
        name: '비활성 관리자',
      },
    ],
    sessions: [],
    materials: [],
    news: [],
    memos: [],
    internalMemoNotes: [],
    partnerRequests: [],
    opportunities: [],
    boardItems: [],
    files: [],
    zebCases: [],
    emailOutbox: [],
    auditLogs: [],
    adminSession: {
      id: 'admin-session-1',
      role: 'admin',
      accountId: 999,
      email: 'admin@thekie.co.kr',
    },
  }
}

type MaterialInput = Omit<MaterialItem, 'id'>
type NewsInput = Omit<NewsItem, 'id'>
type PartnerInput = Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'> & Partial<Pick<PartnerAccount, 'status' | 'password'>>
type PartnerRequestInput = Pick<PartnerRequestRecord, 'kind' | 'title' | 'body'> & Partial<Pick<PartnerRequestRecord, 'customerName'>>
type OpportunityInput = Partial<Pick<
  OpportunityRecord,
  | 'priority'
  | 'internalNote'
  | 'localGovernment'
  | 'ownerDepartment'
  | 'contactPerson'
  | 'certificationType'
  | 'budgetRange'
  | 'procurementChannel'
  | 'ministry'
  | 'bidStatus'
  | 'registeredAt'
  | 'projectStartDate'
  | 'projectEndDate'
  | 'expectedCloseDate'
  | 'dealAmountKrw'
  | 'winProbability'
>>
type AdminOpportunityInput = OpportunityInput & {
  partnerId: number
  title: string
  sourceBody?: string
}

export function loginAdmin(runtime: ProductionRuntime, email: string, password: string): LoginResult {
  const account = runtime.admins.find((admin) => admin.email === email && admin.password === password)

  if (!account || account.status !== 'active') {
    runtime.auditLogs.push({
      actorId: 0,
      action: 'admin_session.denied',
      targetType: 'session',
      targetId: email,
      metadata: { reason: 'not_active_admin' },
    })
    return { ok: false, reason: '활성 관리자 계정만 로그인할 수 있습니다.' }
  }

  const session: RuntimeSession = {
    id: createSessionId('admin', account.id),
    role: 'admin',
    accountId: account.id,
    email: account.email,
  }
  upsertRuntimeSession(runtime, session)

  runtime.auditLogs.push({
    actorId: account.id,
    action: 'admin_session.created',
    targetType: 'session',
    targetId: session.id,
    metadata: { role: session.role },
  })

  return { ok: true, session }
}

export function loginApprovedPartner(runtime: ProductionRuntime, email: string, password: string): LoginResult {
  const account = runtime.partners.find((partner) => partner.email === email && partner.password === password)

  if (!account || account.status !== 'approved') {
    runtime.auditLogs.push({
      actorId: 0,
      action: 'session.denied',
      targetType: 'session',
      targetId: email,
      metadata: { reason: 'not_approved' },
    })
    return { ok: false, reason: '승인된 파트너 계정만 로그인할 수 있습니다.' }
  }

  const session: RuntimeSession = {
    id: createSessionId('partner', account.id),
    role: 'partner',
    accountId: account.id,
    partnerId: account.id,
    email: account.email,
  }
  upsertRuntimeSession(runtime, session)

  runtime.auditLogs.push({
    actorId: account.id,
    action: 'session.created',
    targetType: 'session',
    targetId: session.id,
    metadata: { role: session.role },
  })

  return { ok: true, session }
}

export function createMaterialForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: MaterialInput): MaterialItem {
  assertAdmin(session)
  const material: MaterialItem = {
    id: nextId(runtime.materials),
    title: input.title.trim(),
    type: input.type,
    desc: input.desc.trim(),
    published: input.published,
  }

  runtime.materials.push(material)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.created',
    targetType: 'material',
    targetId: material.id,
    metadata: { published: material.published },
  })

  return material
}

export function createNewsForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: NewsInput): NewsItem {
  assertAdmin(session)
  const news: NewsItem = {
    id: nextId(runtime.news),
    title: input.title.trim(),
    meta: input.meta.trim(),
    category: parseContentCategory(input.category, input.meta),
    excerpt: input.excerpt?.trim() || input.meta.trim(),
    body: input.body?.trim() || input.title.trim(),
    pinned: input.pinned ?? false,
    updatedAt: '방금',
    published: input.published,
  }

  runtime.news.push(news)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.created',
    targetType: 'news',
    targetId: news.id,
    metadata: { category: news.category ?? '정책 트렌드', pinned: news.pinned ?? false, published: news.published },
  })

  return news
}

export function setMaterialPublished(runtime: ProductionRuntime, session: RuntimeSession, materialId: number, published: boolean): MaterialItem {
  assertAdmin(session)
  const material = runtime.materials.find((item) => item.id === materialId)
  if (!material) throw new Error('자료를 찾을 수 없습니다.')
  const updated = { ...material, published }
  runtime.materials = runtime.materials.map((item) => (item.id === materialId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.publish_changed',
    targetType: 'material',
    targetId: materialId,
    metadata: { published },
  })
  return updated
}

export function updateMaterialForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  materialId: number,
  input: Partial<Omit<MaterialItem, 'id'>>,
): MaterialItem {
  assertAdmin(session)
  const material = runtime.materials.find((item) => item.id === materialId)
  if (!material) throw new Error('자료를 찾을 수 없습니다.')

  const updated: MaterialItem = {
    ...material,
    title: input.title?.trim() || material.title,
    type: input.type ?? material.type,
    desc: input.desc?.trim() || material.desc,
    published: input.published ?? material.published,
  }

  runtime.materials = runtime.materials.map((item) => (item.id === materialId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.updated',
    targetType: 'material',
    targetId: materialId,
    metadata: { published: updated.published, type: updated.type },
  })

  return updated
}

export function setNewsPublished(runtime: ProductionRuntime, session: RuntimeSession, newsId: number, published: boolean): NewsItem {
  assertAdmin(session)
  const news = runtime.news.find((item) => item.id === newsId)
  if (!news) throw new Error('공지/정책 콘텐츠를 찾을 수 없습니다.')
  const updated = { ...news, published }
  runtime.news = runtime.news.map((item) => (item.id === newsId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.publish_changed',
    targetType: 'news',
    targetId: newsId,
    metadata: { published },
  })
  return updated
}

export function updateNewsForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  newsId: number,
  input: Partial<Omit<NewsItem, 'id'>>,
): NewsItem {
  assertAdmin(session)
  const news = runtime.news.find((item) => item.id === newsId)
  if (!news) throw new Error('공지/정책 콘텐츠를 찾을 수 없습니다.')

  const updated: NewsItem = {
    ...news,
    title: input.title?.trim() || news.title,
    meta: input.meta?.trim() || news.meta,
    category: parseContentCategory(input.category, news.category ?? news.meta),
    excerpt: input.excerpt?.trim() || news.excerpt,
    body: input.body?.trim() || news.body,
    pinned: input.pinned ?? news.pinned,
    updatedAt: '방금',
    published: input.published ?? news.published,
  }

  runtime.news = runtime.news.map((item) => (item.id === newsId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.updated',
    targetType: 'news',
    targetId: newsId,
    metadata: { category: updated.category ?? '정책 트렌드', pinned: updated.pinned ?? false, published: updated.published },
  })

  return updated
}

export function createPartnerForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: PartnerInput): AdminPartnerAccount {
  assertAdmin(session)
  const email = input.email.trim().toLowerCase()
  if (!email) throw new Error('파트너 이메일을 입력해주세요.')
  if (runtime.partners.some((partner) => partner.email.toLowerCase() === email)) {
    throw new Error('이미 등록된 파트너 이메일입니다.')
  }

  const partner: PartnerAccount = {
    id: nextId(runtime.partners),
    partnerName: input.partnerName.trim() || '신규 파트너',
    email,
    password: input.password?.trim() || 'thekie-partner',
    status: parsePartnerStatus(input.status, 'pending'),
    partnerType: parsePartnerType(input.partnerType, '영업 파트너'),
  }

  runtime.partners.push(partner)
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: partner.email,
    template: 'partner.invited',
    subject: '[THEKIE] 파트너 포털 계정이 등록되었습니다',
    payload: {
      partnerId: partner.id,
      partnerName: partner.partnerName,
      partnerType: partner.partnerType,
      status: partner.status,
    },
    sendStatus: 'pending',
    attempts: 0,
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.created',
    targetType: 'partner',
    targetId: partner.id,
    metadata: {
      partnerType: partner.partnerType,
      status: partner.status,
    },
  })

  return toAdminPartnerAccount(partner)
}

export function listPartnersForAdmin(runtime: ProductionRuntime, session: RuntimeSession): AdminPartnerAccount[] {
  assertAdmin(session)
  return runtime.partners.map(toAdminPartnerAccount)
}

export function updatePartnerForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  partnerId: number,
  input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>,
): AdminPartnerAccount {
  assertAdmin(session)
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')

  const updated: PartnerAccount = {
    ...partner,
    partnerType: parsePartnerType(input.partnerType, partner.partnerType),
    status: parsePartnerStatus(input.status, partner.status),
  }

  runtime.partners = runtime.partners.map((item) => (item.id === partnerId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.updated',
    targetType: 'partner',
    targetId: partnerId,
    metadata: {
      partnerType: updated.partnerType,
      status: updated.status,
    },
  })

  return toAdminPartnerAccount(updated)
}

export function resetPartnerPasswordForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  partnerId: number,
): { partner: AdminPartnerAccount; temporaryPassword: string } {
  assertAdmin(session)
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')

  const temporaryPassword = createTemporaryPassword(partner)
  const updated: PartnerAccount = { ...partner, password: temporaryPassword }
  runtime.partners = runtime.partners.map((item) => (item.id === partnerId ? updated : item))
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: partner.email,
    template: 'partner.password_reset',
    subject: '[THEKIE] 파트너 포털 임시 비밀번호가 발급되었습니다',
    payload: {
      partnerId: partner.id,
      partnerName: partner.partnerName,
      temporaryPassword,
    },
    sendStatus: 'pending',
    attempts: 0,
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.password_reset',
    targetType: 'partner',
    targetId: partnerId,
    metadata: { email: partner.email },
  })

  return {
    partner: toAdminPartnerAccount(updated),
    temporaryPassword,
  }
}

export function listPublishedMaterials(runtime: ProductionRuntime): MaterialItem[] {
  return runtime.materials.filter((item) => item.published)
}

export function listPublishedNews(runtime: ProductionRuntime): NewsItem[] {
  return runtime.news
    .filter((item) => item.published)
    .sort((left, right) => Number(right.pinned ?? false) - Number(left.pinned ?? false) || right.id - left.id)
}

export function getPartnerProfileForSession(runtime: ProductionRuntime, session: RuntimeSession): PartnerProfileSummary {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)

  return {
    ...toAdminPartnerAccount(partner),
    benefitSummary: partnerBenefitSummary(partner.partnerType),
    recommendedActions: partnerRecommendedActions(partner.partnerType),
  }
}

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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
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
    sendStatus: 'pending',
    attempts: 0,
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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: session.email,
    template: 'memo.shared',
    subject: '[THEKIE] 공유 메모가 접수되었습니다',
    payload: { memoId, title: memo.title },
    sendStatus: 'pending',
    attempts: 0,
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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: `${memo.partner}@example.com`,
    template: 'memo.status_changed',
    subject: '[THEKIE] 공유 메모 상태가 변경되었습니다',
    payload: { memoId, status },
    sendStatus: 'pending',
    attempts: 0,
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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: session.role === 'partner' ? runtime.adminSession.email : `${memo.partner}@example.com`,
    template: 'memo.comment',
    subject: '[THEKIE] 공유 메모 댓글이 등록되었습니다',
    payload: { memoId, role: session.role },
    sendStatus: 'pending',
    attempts: 0,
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

  const opportunity: OpportunityRecord = {
    id: nextId(runtime.opportunities),
    sourceMemoId: memo.id,
    assignedPartnerIds: partner ? [partner.id] : [],
    partnerName: memo.partner,
    partnerType: memo.partnerType,
    title: memo.title,
    stage: '상담 예정',
    priority: input.priority ?? '보통',
    localGovernment: input.localGovernment?.trim() || extractOpportunityHint(memo.originalBody || memo.body, '지자체') || '확인 필요',
    ownerDepartment: input.ownerDepartment?.trim() || '확인 필요',
    contactPerson: input.contactPerson?.trim() || '확인 필요',
    certificationType: parseCertificationType(input.certificationType, memo.originalBody || memo.body),
    budgetRange: input.budgetRange?.trim() || '예산 확인 필요',
    procurementChannel: parseProcurementChannel(input.procurementChannel, memo.originalBody || memo.body),
    ministry: parseMinistry(input.ministry, memo.originalBody || memo.body),
    bidStatus: parseBidStatus(input.bidStatus, memo.originalBody || memo.body),
    registeredAt: input.registeredAt ?? businessToday,
    daysSinceRegistered: daysSince(input.registeredAt ?? businessToday),
    projectStartDate: input.projectStartDate?.trim() || '미정',
    projectEndDate: input.projectEndDate?.trim() || '미정',
    expectedCloseDate: input.expectedCloseDate?.trim() || '미정',
    dealAmountKrw: clampMoney(input.dealAmountKrw),
    winProbability: clampProbability(input.winProbability),
    internalNote: input.internalNote?.trim() ?? '',
    createdBy: session.accountId,
    createdAt: '방금',
  }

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
    const acknowledgedResponseIds = new Set(boardItems
      .filter((item) => item.type === 'status_change' && item.title === 'THEKIE 답변 확인' && item.parentBoardItemId !== undefined)
      .map((item) => item.parentBoardItemId))
    const adminResponses = boardItems.filter((item) => item.type === 'admin_response')
    const latestItem = boardItems[0]

    return {
      opportunityId: opportunity.id,
      totalCount: boardItems.length,
      supportRequestCount: boardItems.filter((item) => item.type === 'support_request').length,
      adminResponseCount: adminResponses.length,
      unacknowledgedAdminResponseCount: adminResponses.filter((item) => !acknowledgedResponseIds.has(item.id)).length,
      latestTitle: latestItem?.title ?? '',
      latestCreatedAt: latestItem?.createdAt ?? '',
    }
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

  return createBoardItem(runtime, session, {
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

  const boardItem = createBoardItem(runtime, session, {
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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: runtime.adminSession.email,
    template: 'board.support_requested',
    subject: '[THEKIE] 파트너 보드 지원 요청이 접수되었습니다',
    payload: {
      opportunityId: opportunity.id,
      boardItemId: boardItem.id,
      partnerName: partner.partnerName,
      title: boardItem.title,
    },
    sendStatus: 'pending',
    attempts: 0,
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
  const updatedOpportunity: OpportunityRecord = {
    ...opportunity,
    stage: progressResultStage(input.resultStatus),
    dealAmountKrw: amountKrw ?? opportunity.dealAmountKrw,
    expectedCloseDate: expectedCloseDate ?? opportunity.expectedCloseDate,
    winProbability: winProbability ?? opportunity.winProbability,
  }

  runtime.opportunities = runtime.opportunities.map((item) => (item.id === opportunityId ? updatedOpportunity : item))

  return createBoardItem(runtime, session, {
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

  const boardItem = createBoardItem(runtime, session, {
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
    runtime.emailOutbox.push({
      id: nextId(runtime.emailOutbox),
      to: targetPartner.email,
      template: 'board.admin_responded',
      subject: '[THEKIE] 지원 요청에 답변이 등록되었습니다',
      payload: {
        opportunityId: opportunity.id,
        boardItemId: boardItem.id,
        parentBoardItemId: parent?.id ?? 0,
        title: opportunity.title,
      },
      sendStatus: 'pending',
      attempts: 0,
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

  const boardItem = createBoardItem(runtime, session, {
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
  runtime.emailOutbox.push({
    id: nextId(runtime.emailOutbox),
    to: runtime.adminSession.email,
    template: 'board.partner_acknowledged',
    subject: '[THEKIE] 파트너가 답변을 확인했습니다',
    payload: {
      opportunityId,
      boardItemId: boardItem.id,
      adminResponseId: adminResponse.id,
      partnerName: partner.partnerName,
    },
    sendStatus: 'pending',
    attempts: 0,
  })

  return boardItem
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
    createBoardItem(runtime, session, {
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

  const updated: OpportunityRecord = {
    ...opportunity,
    stage: parseOpportunityStage(input.stage, opportunity.stage),
    priority: parseOpportunityPriority(input.priority, opportunity.priority),
    localGovernment: input.localGovernment?.trim() || opportunity.localGovernment,
    ownerDepartment: input.ownerDepartment?.trim() || opportunity.ownerDepartment,
    contactPerson: input.contactPerson?.trim() || opportunity.contactPerson,
    certificationType: parseCertificationType(input.certificationType, opportunity.certificationType),
    budgetRange: input.budgetRange?.trim() || opportunity.budgetRange,
    procurementChannel: parseProcurementChannel(input.procurementChannel, opportunity.procurementChannel),
    ministry: parseMinistry(input.ministry, opportunity.ministry),
    bidStatus: parseBidStatus(input.bidStatus, opportunity.bidStatus),
    registeredAt: input.registeredAt ?? opportunity.registeredAt,
    daysSinceRegistered: daysSince(input.registeredAt ?? opportunity.registeredAt),
    projectStartDate: input.projectStartDate?.trim() || opportunity.projectStartDate,
    projectEndDate: input.projectEndDate?.trim() || opportunity.projectEndDate,
    expectedCloseDate: input.expectedCloseDate?.trim() || opportunity.expectedCloseDate,
    dealAmountKrw: input.dealAmountKrw === undefined ? opportunity.dealAmountKrw : clampMoney(input.dealAmountKrw),
    winProbability: input.winProbability === undefined ? opportunity.winProbability : clampProbability(input.winProbability),
    internalNote: input.internalNote === undefined ? opportunity.internalNote : input.internalNote.trim(),
  }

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

export function convertMemoToZebCaseForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  memoId: number,
  input: AdminMemoZebInput,
): { zebCase: ZebCaseRecord; created: boolean } {
  assertAdmin(session)
  const memo = findMemo(runtime, memoId)
  if (!memo.shared) {
    throw new Error('공유된 메모만 ZEB 검토로 전환할 수 있습니다.')
  }

  const existing = runtime.zebCases.find((item) => item.sourceMemoId === memoId)
  if (existing) {
    return { zebCase: existing, created: false }
  }

  const partner = findMemoOwner(runtime, memo)

  const evaluationInput = {
    address: input.address?.trim() || '주소 보완 필요',
    buildingUse: input.buildingUse?.trim() || '용도 보완 필요',
    areaM2: input.areaM2 ?? 0,
    floors: input.floors?.trim() || '층수 보완 필요',
    buildingType: input.buildingType?.trim() || '건물유형 보완 필요',
    primaryDemandKwhM2Year: input.primaryDemandKwhM2Year,
    primaryProductionKwhM2Year: input.primaryProductionKwhM2Year,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? false,
  }
  const evaluation = evaluateZebReview(evaluationInput)
  const zebCase: ZebCaseRecord = {
    id: nextId(runtime.zebCases),
    partnerId: partner.id,
    sourceMemoId: memo.id,
    ...evaluationInput,
    energyIndependenceRate: evaluation.energyIndependenceRate,
    confidence: evaluation.confidence,
    expectedGrade: evaluation.expectedGrade,
    status: evaluation.status,
    missing: evaluation.missing,
    privateCost: evaluation.privateCost,
    privateFormula: evaluation.privateFormula,
    meteringRecommendation: evaluation.meteringRecommendation,
  }

  runtime.zebCases.push(zebCase)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'zeb_case.converted_from_memo',
    targetType: 'zeb_case',
    targetId: zebCase.id,
    metadata: { sourceMemoId: memo.id, confidence: zebCase.confidence, status: zebCase.status },
  })

  return { zebCase, created: true }
}

export function registerFileForReview(runtime: ProductionRuntime, session: RuntimeSession, input: ReviewFileInput): ReviewFile {
  assertKnownSession(session)
  const extension = input.fileName.split('.').pop()?.toLowerCase() ?? ''

  if (!allowedExtensions.has(extension)) {
    throw new Error('허용되지 않는 파일 형식입니다.')
  }

  if (input.byteSize > maxFileSize) {
    throw new Error('파일 용량은 30MB 이하만 허용됩니다.')
  }

  assertReviewFileTarget(runtime, session, input.linkedType, input.linkedId)

  const file: ReviewFile = {
    id: nextId(runtime.files),
    fileName: input.fileName,
    storageKey: input.storageKey ?? `pending/${nextId(runtime.files)}-${input.fileName}`,
    sha256: input.sha256,
    extension,
    byteSize: input.byteSize,
    linkedType: input.linkedType,
    linkedId: input.linkedId,
    scanStatus: 'queued',
    extractionStatus: 'pending',
  }

  runtime.files.push(file)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.registered',
    targetType: 'file',
    targetId: file.id,
    metadata: { extension, byteSize: input.byteSize },
  })

  return file
}

export function setFileScanStatus(runtime: ProductionRuntime, session: RuntimeSession, fileId: number, scanStatus: ReviewFile['scanStatus'], reason: string): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')

  const updated = { ...file, scanStatus }
  runtime.files = runtime.files.map((item) => (item.id === fileId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.scan_status_changed',
    targetType: 'file',
    targetId: fileId,
    metadata: { scanStatus, reason },
  })

  return updated
}

export function getCleanReviewFileForAdmin(runtime: ProductionRuntime, session: RuntimeSession, fileId: number): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')
  if (file.scanStatus !== 'clean') {
    throw new Error('보안 검사를 통과한 파일만 다운로드할 수 있습니다.')
  }
  return file
}

export function deleteReviewFileForAdmin(runtime: ProductionRuntime, session: RuntimeSession, fileId: number): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')

  runtime.files = runtime.files.filter((item) => item.id !== fileId)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.deleted',
    targetType: 'file',
    targetId: fileId,
    metadata: {
      storageKey: file.storageKey,
      scanStatus: file.scanStatus,
      linkedType: file.linkedType,
      linkedId: file.linkedId,
    },
  })

  return file
}

export type EmailSender = {
  send: (item: EmailOutboxItem) => Promise<{ ok: true; providerMessageId: string } | { ok: false; errorMessage: string }>
}

export async function dispatchEmailOutbox(runtime: ProductionRuntime, sender: EmailSender): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0

  for (const item of runtime.emailOutbox.filter((email) => email.sendStatus === 'pending' || email.sendStatus === 'failed')) {
    const result = await sender.send(item)
    const nextItem: EmailOutboxItem = {
      ...item,
      attempts: item.attempts + 1,
      sendStatus: result.ok ? 'sent' : 'failed',
      providerMessageId: result.ok ? result.providerMessageId : item.providerMessageId,
      lastError: result.ok ? undefined : result.errorMessage,
    }
    runtime.emailOutbox = runtime.emailOutbox.map((email) => (email.id === item.id ? nextItem : email))

    if (result.ok) {
      sent += 1
      runtime.auditLogs.push({
        actorId: 0,
        action: 'email.sent',
        targetType: 'email',
        targetId: item.id,
        metadata: { template: item.template, providerMessageId: result.providerMessageId },
      })
    } else {
      failed += 1
      runtime.auditLogs.push({
        actorId: 0,
        action: 'email.failed',
        targetType: 'email',
        targetId: item.id,
        metadata: { template: item.template, errorMessage: result.errorMessage },
      })
    }
  }

  return { sent, failed }
}

export function listEmailOutboxForAdmin(runtime: ProductionRuntime, session: RuntimeSession, limit = 50): EmailOutboxItem[] {
  assertAdmin(session)
  const safeLimit = Math.max(1, Math.min(limit, 100))
  return [...runtime.emailOutbox].reverse().slice(0, safeLimit)
}

export function createZebCaseForSession(runtime: ProductionRuntime, session: RuntimeSession, input: ZebCaseInput): ZebCaseRecord {
  assertPartner(session)
  const partnerId = session.partnerId
  const evaluation = evaluateZebReview({
    ...input,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? /bems|원격검침/i.test(input.buildingType),
  })

  const zebCase: ZebCaseRecord = {
    id: nextId(runtime.zebCases),
    partnerId,
    ...input,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? /bems|원격검침/i.test(input.buildingType),
    energyIndependenceRate: evaluation.energyIndependenceRate,
    confidence: evaluation.confidence,
    expectedGrade: evaluation.expectedGrade,
    status: evaluation.status,
    missing: evaluation.missing,
    privateCost: evaluation.privateCost,
    privateFormula: evaluation.privateFormula,
    meteringRecommendation: evaluation.meteringRecommendation,
  }

  runtime.zebCases.push(zebCase)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'zeb_case.created',
    targetType: 'zeb_case',
    targetId: zebCase.id,
    metadata: { confidence: zebCase.confidence, expectedGrade: zebCase.expectedGrade },
  })

  return zebCase
}

export function toPartnerZebResult(zebCase: ZebCaseRecord): PartnerZebResult {
  return {
    id: zebCase.id,
    confidence: zebCase.confidence,
    expectedGrade: zebCase.expectedGrade,
    status: zebCase.status,
    missing: [...zebCase.missing],
    energyIndependenceRate: zebCase.energyIndependenceRate,
    disclaimer: partnerZebDisclaimer,
    nextStepNotice: partnerZebNextStepNotice,
  }
}

export function listAdminZebCases(runtime: ProductionRuntime, session: RuntimeSession): AdminZebCaseView[] {
  assertAdmin(session)

  return runtime.zebCases.map((zebCase) => ({
    ...zebCase,
    partnerName: findPartner(runtime, zebCase.partnerId).partnerName,
    files: runtime.files.filter((file) => file.linkedType === 'zeb_case' && file.linkedId === zebCase.id),
  }))
}

export function listAuditLogsForAdmin(runtime: ProductionRuntime, session: RuntimeSession, limit = 50): AuditLogItem[] {
  assertAdmin(session)
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100)
  return runtime.auditLogs.slice(-safeLimit).reverse()
}

function assertPartner(session: RuntimeSession): asserts session is RuntimeSession & { role: 'partner'; partnerId: number } {
  if (session.role !== 'partner' || !session.partnerId) {
    throw new Error('파트너 세션이 필요합니다.')
  }
}

function assertAdmin(session: RuntimeSession): asserts session is RuntimeSession & { role: 'admin' } {
  if (session.role !== 'admin') {
    throw new Error('관리자 세션이 필요합니다.')
  }
}

function assertKnownSession(session: RuntimeSession) {
  if (!session.accountId) {
    throw new Error('로그인이 필요합니다.')
  }
}

function parsePartnerType(value: PartnerType | undefined, fallback: PartnerType): PartnerType {
  if (value === '전략적 파트너' || value === '영업 파트너' || value === '우수 파트너') return value
  return fallback
}

function parsePartnerStatus(value: PartnerAccount['status'] | undefined, fallback: PartnerAccount['status']): PartnerAccount['status'] {
  if (value === 'approved' || value === 'pending' || value === 'blocked') return value
  return fallback
}

function parseContentCategory(value: NewsItem['category'] | undefined, fallback: string | undefined): NonNullable<NewsItem['category']> {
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

function parsePartnerRequestKind(value: string): PartnerRequestKind {
  if (value === '고객 소개' || value === 'ZEB 검토' || value === '자료 요청' || value === '기술 문의' || value === '지원 요청') return value
  return '고객 소개'
}

function partnerBenefitSummary(partnerType: PartnerType): string {
  if (partnerType === '전략적 파트너') return '공동 영업, 우선 검토, 프로젝트 협력 범위를 기준으로 혜택 후보가 누적됩니다.'
  if (partnerType === '우수 파트너') return '검토 품질과 반복 성과를 기준으로 우선 지원과 리워드 후보가 누적됩니다.'
  return '고객 소개와 메모 공유 성과를 기준으로 리워드 후보가 누적됩니다.'
}

function partnerRecommendedActions(partnerType: PartnerType): string[] {
  const base = [
    '고객 상담 메모를 먼저 작성하고 THEKIE에 공유',
    '주소, 용도, 연면적, 층수, 최근 에너지 자료 보유 여부 확인',
  ]
  if (partnerType === '전략적 파트너') return [...base, '공동 제안 가능성이 있는 고객은 고객 소개 문의로 접수']
  if (partnerType === '우수 파트너') return [...base, '검토 완료 후 성공/실패 사유를 메모 댓글로 보완']
  return [...base, '상담 가능성이 낮아도 현장 단서를 짧게 남겨 영업기회 후보로 전환']
}

function parseOpportunityStage(value: OpportunityRecord['stage'] | undefined, fallback: OpportunityRecord['stage']): OpportunityRecord['stage'] {
  if (value === '상담 예정' || value === '견적 준비' || value === '제안 진행' || value === '계약' || value === '실패' || value === '보류') return value
  return fallback
}

function parseOpportunityPriority(value: OpportunityRecord['priority'] | undefined, fallback: OpportunityRecord['priority']): OpportunityRecord['priority'] {
  if (value === '낮음' || value === '보통' || value === '높음') return value
  return fallback
}

function parseCertificationType(value: OpportunityRecord['certificationType'] | undefined, text = ''): OpportunityRecord['certificationType'] {
  if (value === '예비인증' || value === '본인증' || value === '해당없음') return value
  if (text.includes('예비인증')) return '예비인증'
  if (text.includes('본인증')) return '본인증'
  return '해당없음'
}

function parseProcurementChannel(value: OpportunityRecord['procurementChannel'] | undefined, text = ''): OpportunityRecord['procurementChannel'] {
  if (value === '조달청' || value === '수의/직접' || value === '민간' || value === '기타') return value
  if (text.includes('조달청') || text.includes('나라장터')) return '조달청'
  if (text.includes('수의') || text.includes('직접')) return '수의/직접'
  if (text.includes('민간')) return '민간'
  return '기타'
}

function parseMinistry(value: OpportunityRecord['ministry'] | undefined, text = ''): OpportunityRecord['ministry'] {
  if (value === '국방부' || value === '국토부' || value === '산업부' || value === '환경부' || value === '지자체' || value === '기타') return value
  if (text.includes('국방부')) return '국방부'
  if (text.includes('국토부')) return '국토부'
  if (text.includes('산업부')) return '산업부'
  if (text.includes('환경부')) return '환경부'
  if (text.includes('시청') || text.includes('군청') || text.includes('구청') || text.includes('지자체')) return '지자체'
  return '기타'
}

function parseBidStatus(value: OpportunityRecord['bidStatus'] | undefined, text = ''): OpportunityRecord['bidStatus'] {
  if (value === '입찰 전' || value === '입찰 후' || value === '수의 검토' || value === '미정') return value
  if (text.includes('입찰 전') || text.includes('입찰전')) return '입찰 전'
  if (text.includes('입찰 후') || text.includes('입찰후')) return '입찰 후'
  if (text.includes('수의')) return '수의 검토'
  return '미정'
}

function daysSince(registeredAt: string) {
  const start = Date.parse(`${registeredAt}T00:00:00+09:00`)
  const end = Date.parse(`${businessToday}T00:00:00+09:00`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return 0
  return Math.floor((end - start) / 86_400_000)
}

function clampMoney(value: number | undefined) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.trunc(value ?? 0))
}

function clampProbability(value: number | undefined) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.trunc(value ?? 0)))
}

function extractOpportunityHint(text: string, key: string) {
  const match = text.match(new RegExp(`${key}[:：]?\\\\s*([^\\\\n.]+)`))
  return match?.[1]?.trim()
}

function toAdminPartnerAccount(partner: PartnerAccount): AdminPartnerAccount {
  return {
    id: partner.id,
    partnerName: partner.partnerName,
    email: partner.email,
    status: partner.status,
    partnerType: partner.partnerType,
  }
}

function findPartner(runtime: ProductionRuntime, partnerId: number | undefined) {
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner
}

function findMemo(runtime: ProductionRuntime, memoId: number) {
  const memo = runtime.memos.find((item) => item.id === memoId)
  if (!memo) throw new Error('메모를 찾을 수 없습니다.')
  return memo
}

function findMemoForPartner(runtime: ProductionRuntime, memoId: number, partnerId: number | undefined) {
  const partner = findPartner(runtime, partnerId)
  const memo = findMemo(runtime, memoId)
  if (memo.partnerId !== undefined) {
    if (memo.partnerId !== partner.id) throw new Error('본인 메모만 사용할 수 있습니다.')
    return memo
  }
  if (memo.partner !== partner.partnerName) throw new Error('본인 메모만 사용할 수 있습니다.')
  return memo
}

function findMemoOwner(runtime: ProductionRuntime, memo: Memo) {
  if (memo.partnerId !== undefined) return findPartner(runtime, memo.partnerId)
  const partner = runtime.partners.find((item) => item.partnerName === memo.partner)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner
}

function assertReviewFileTarget(runtime: ProductionRuntime, session: RuntimeSession, linkedType: ReviewFile['linkedType'], linkedId: number) {
  if (linkedType === 'memo') {
    if (session.role === 'partner') {
      findMemoForPartner(runtime, linkedId, session.partnerId)
      return
    }
    findMemo(runtime, linkedId)
    return
  }

  const zebCase = runtime.zebCases.find((item) => item.id === linkedId)
  if (!zebCase) throw new Error('검토 파일을 연결할 대상을 찾을 수 없습니다.')
  if (session.role === 'partner' && zebCase.partnerId !== session.partnerId) {
    throw new Error('본인 검토 파일만 등록할 수 있습니다.')
  }
}

function findOpportunity(runtime: ProductionRuntime, opportunityId: number) {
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
  const responses = runtime.boardItems.filter((item) => (
    item.opportunityId === supportRequest.opportunityId
    && item.type === 'admin_response'
    && item.visibility === 'partner_visible'
    && item.parentBoardItemId === supportRequest.id
  ))
  const acknowledged = responses.some((response) => runtime.boardItems.some((item) => (
    item.opportunityId === supportRequest.opportunityId
    && item.type === 'status_change'
    && item.title === 'THEKIE 답변 확인'
    && item.parentBoardItemId === response.id
  )))

  return {
    boardItemId: supportRequest.id,
    opportunityId: opportunity.id,
    opportunityTitle: opportunity.title,
    partnerId: supportRequest.partnerId,
    partnerName: supportRequest.partnerName ?? partner?.partnerName ?? opportunity.partnerName,
    partnerType: partner?.partnerType ?? opportunity.partnerType,
    title: supportRequest.title,
    body: supportRequest.body,
    requestType: supportRequest.requestType,
    supportStatus: supportRequest.supportStatus,
    status: adminBoardInboxStatus(supportRequest, responses.length, acknowledged),
    responseCount: responses.length,
    acknowledged,
    createdAt: supportRequest.createdAt,
    requestedDueDate: supportRequest.requestedDueDate,
    expectedCloseDate: opportunity.expectedCloseDate,
    dealAmountKrw: opportunity.dealAmountKrw,
    winProbability: opportunity.winProbability,
    priority: opportunity.priority,
    bidStatus: opportunity.bidStatus,
    localGovernment: opportunity.localGovernment,
    ownerDepartment: opportunity.ownerDepartment,
  }
}

function adminBoardInboxStatus(supportRequest: BoardItemRecord, responseCount: number, acknowledged: boolean): AdminBoardInboxStatus {
  if (supportRequest.supportStatus === '보류') return '보류'
  if (responseCount === 0 && supportRequest.supportStatus !== '답변완료') return '미답변'
  if (acknowledged || supportRequest.supportStatus === '답변완료') return '확인완료'
  return '확인대기'
}

function compareAdminBoardInboxItems(left: AdminBoardInboxItem, right: AdminBoardInboxItem) {
  const statusWeight: Record<AdminBoardInboxStatus, number> = {
    미답변: 0,
    확인대기: 1,
    보류: 2,
    확인완료: 3,
  }
  const statusDiff = statusWeight[left.status] - statusWeight[right.status]
  if (statusDiff !== 0) return statusDiff

  const priorityWeight: Record<OpportunityRecord['priority'], number> = {
    높음: 0,
    보통: 1,
    낮음: 2,
  }
  const priorityDiff = priorityWeight[left.priority] - priorityWeight[right.priority]
  if (priorityDiff !== 0) return priorityDiff
  return right.boardItemId - left.boardItemId
}

function createSessionId(role: SessionRole, accountId: number) {
  const randomPart = Math.random().toString(36).slice(2, 12)
  return `${role}-session-${accountId}-${Date.now().toString(36)}-${randomPart}`
}

function upsertRuntimeSession(runtime: ProductionRuntime, session: RuntimeSession) {
  runtime.sessions = runtime.sessions.filter((item) => !(item.role === session.role && item.accountId === session.accountId))
  runtime.sessions.push(session)
}

function requireTitle(value: string) {
  const title = value.trim()
  if (!title) throw new Error('제목을 입력해주세요.')
  return title
}

function requireBody(value: string) {
  const body = value.trim()
  if (!body) throw new Error('본문을 입력해주세요.')
  return body
}

function normalizeChips(chips: string[] | undefined) {
  return [...new Set((chips ?? []).map((chip) => chip.trim()).filter(Boolean))]
}

function progressResultStage(resultStatus: ProgressResultStatus): OpportunityRecord['stage'] {
  if (resultStatus === '상담중') return '상담 예정'
  if (resultStatus === '견적제출') return '견적 준비'
  if (resultStatus === '수주') return '계약'
  if (resultStatus === '실패') return '실패'
  return '보류'
}

function parseSupportRequestType(value: SupportRequestType | undefined): SupportRequestType | undefined {
  if (value === undefined) return undefined
  const allowed: SupportRequestType[] = ['자료 요청', '기술 검토', '견적 방향', '제안서 방향', '동행 미팅', '기타']
  if (!allowed.includes(value)) throw new Error('지원 유형을 확인해주세요.')
  return value
}

function createBoardItem(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  input: Omit<BoardItemRecord, 'id' | 'createdBy' | 'createdByRole' | 'createdAt' | 'updatedAt'>,
) {
  const boardItem: BoardItemRecord = {
    id: nextId(runtime.boardItems),
    ...input,
    createdBy: session.accountId,
    createdByRole: session.role,
    createdAt: '방금',
    updatedAt: '방금',
  }

  runtime.boardItems.push(boardItem)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'board_item.created',
    targetType: 'board_item',
    targetId: boardItem.id,
    metadata: { opportunityId: boardItem.opportunityId, type: boardItem.type, visibility: boardItem.visibility },
  })

  return boardItem
}

function createTemporaryPassword(partner: PartnerAccount) {
  const entropy = Math.random().toString(36).slice(2, 8)
  const timePart = Date.now().toString(36).slice(-4)
  return `thekie-${partner.id}-${timePart}-${entropy}`
}

function replaceMemo(runtime: ProductionRuntime, memo: Memo) {
  runtime.memos = runtime.memos.map((item) => (item.id === memo.id ? memo : item))
}

function nextId(items: Array<{ id: number }>) {
  return items.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1
}
