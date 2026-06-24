import type { MaterialItem, Memo, NewsItem, PartnerType } from '../types/domain'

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
  template:
    | 'memo.shared'
    | 'memo.status_changed'
    | 'memo.comment'
    | 'partner.invited'
    | 'partner.password_reset'
    | 'partner.request_submitted'
    | 'board.support_requested'
    | 'board.admin_responded'
    | 'board.partner_acknowledged'
    | 'provider.preflight'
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
