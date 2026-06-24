import type { MaterialItem, Memo, MemoStatus, NewsItem } from '../types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, AdminZebCaseView, AuditLogItem, BoardItemRecord, BoardItemVisibility, EmailOutboxItem, InternalMemoNote, OpportunityRecord, PartnerAccount, PartnerOpportunityBoardSummary, PartnerProfileSummary, PartnerRequestKind, PartnerRequestRecord, PartnerZebResult, ProgressResultStatus, ReviewFile, SupportRequestStatus, SupportRequestType } from '../server/productionWorkflow'
import type { RuntimeDoctorReport } from '../types/runtimeDoctor'

type Transport = (request: Request) => Promise<Response>

export type ApiClientConfig = {
  baseUrl: string
  transport?: Transport
}

export type LoginResponse = {
  token: string
  role: 'partner' | 'admin'
  partnerName?: string
  partnerType?: string
  adminName?: string
}

export type ZebCaseCreateInput = {
  address: string
  buildingUse: string
  areaM2: number
  floors: string
  buildingType: string
  primaryDemandKwhM2Year?: number
  primaryProductionKwhM2Year?: number
  hasEnergyManagementSystem?: boolean
}

export type FileUploadInput = {
  fileName: string
  byteSize: number
  linkedType: 'memo' | 'zeb_case'
  linkedId: number
  contentBase64: string
}

export type AdminOpportunityCreateInput = Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'stage' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>> & {
  partnerId: number
  title: string
  sourceBody?: string
}

export type DownloadedReviewFile = {
  fileName: string
  contentType: string
  content: Uint8Array
}

export function createApiClient(config: ApiClientConfig) {
  const transport = config.transport ?? fetch

  async function requestJson<T>(path: string, options: { method?: string; token?: string; body?: unknown } = {}): Promise<T> {
    const response = await transport(new Request(`${config.baseUrl}${path}`, {
      method: options.method ?? (options.body ? 'POST' : 'GET'),
      headers: {
        ...(options.body ? { 'content-type': 'application/json' } : {}),
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    }))

    const body = await response.json()
    if (!response.ok) {
      const message = typeof body?.error === 'string' ? body.error : 'API 요청에 실패했습니다.'
      throw new Error(message)
    }

    return body as T
  }

  async function requestEmpty(path: string, options: { method: string; token?: string }): Promise<void> {
    const response = await transport(new Request(`${config.baseUrl}${path}`, {
      method: options.method,
      headers: {
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
    }))

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const message = typeof body?.error === 'string' ? body.error : 'API 요청에 실패했습니다.'
      throw new Error(message)
    }
  }

  async function requestBinary(path: string, options: { token?: string } = {}): Promise<DownloadedReviewFile> {
    const response = await transport(new Request(`${config.baseUrl}${path}`, {
      headers: {
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
    }))

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const message = typeof body?.error === 'string' ? body.error : 'API 요청에 실패했습니다.'
      throw new Error(message)
    }

    return {
      fileName: fileNameFromContentDisposition(response.headers.get('content-disposition')),
      contentType: response.headers.get('content-type') ?? 'application/octet-stream',
      content: new Uint8Array(await response.arrayBuffer()),
    }
  }

  return {
    login(email: string, password: string) {
      return requestJson<LoginResponse>('/api/auth/login', { body: { email, password } })
    },
    loginAdmin(email: string, password: string) {
      return requestJson<LoginResponse>('/api/admin/auth/login', { body: { email, password } })
    },
    getSession(token: string) {
      return requestJson<LoginResponse>('/api/auth/session', { token })
    },
    listMaterials() {
      return requestJson<MaterialItem[]>('/api/materials')
    },
    listNews() {
      return requestJson<NewsItem[]>('/api/news')
    },
    getPartnerProfile(token: string) {
      return requestJson<PartnerProfileSummary>('/api/partner/profile', { token })
    },
    createPartnerRequest(token: string, input: { kind: PartnerRequestKind; title: string; body: string; customerName?: string }) {
      return requestJson<PartnerRequestRecord>('/api/partner/requests', { token, body: input })
    },
    listPartnerRequests(token: string) {
      return requestJson<PartnerRequestRecord[]>('/api/admin/partner-requests', { token })
    },
    createMaterial(token: string, input: Omit<MaterialItem, 'id'>) {
      return requestJson<MaterialItem>('/api/admin/materials', { token, body: input })
    },
    updateMaterial(token: string, materialId: number, input: Partial<Omit<MaterialItem, 'id'>>) {
      return requestJson<MaterialItem>(`/api/admin/materials/${materialId}`, { method: 'PATCH', token, body: input })
    },
    createNews(token: string, input: Omit<NewsItem, 'id'>) {
      return requestJson<NewsItem>('/api/admin/news', { token, body: input })
    },
    updateNews(token: string, newsId: number, input: Partial<Omit<NewsItem, 'id'>>) {
      return requestJson<NewsItem>(`/api/admin/news/${newsId}`, { method: 'PATCH', token, body: input })
    },
    setMaterialPublished(token: string, materialId: number, published: boolean) {
      return requestJson<MaterialItem>(`/api/admin/materials/${materialId}/publish`, { method: 'PATCH', token, body: { published } })
    },
    setNewsPublished(token: string, newsId: number, published: boolean) {
      return requestJson<NewsItem>(`/api/admin/news/${newsId}/publish`, { method: 'PATCH', token, body: { published } })
    },
    listMemos(token: string) {
      return requestJson<Memo[]>('/api/memos', { token })
    },
    createMemo(token: string, body: string) {
      return requestJson<Memo>('/api/memos', { token, body: { body } })
    },
    updateMemo(token: string, memoId: number, body: string) {
      return requestJson<Memo>(`/api/memos/${memoId}`, { method: 'PATCH', token, body: { body } })
    },
    shareMemo(token: string, memoId: number) {
      return requestJson<Memo>(`/api/memos/${memoId}/share`, { method: 'POST', token, body: {} })
    },
    addMemoComment(token: string, memoId: number, body: string, internalNote = '') {
      return requestJson<Memo>(`/api/memos/${memoId}/comments`, { token, body: { body, internalNote } })
    },
    createInternalMemoNote(token: string, memoId: number, body: string) {
      return requestJson<InternalMemoNote>(`/api/admin/memos/${memoId}/internal-notes`, { token, body: { body } })
    },
    listInternalMemoNotes(token: string, memoId: number) {
      return requestJson<InternalMemoNote[]>(`/api/admin/memos/${memoId}/internal-notes`, { token })
    },
    changeMemoStatus(token: string, memoId: number, status: MemoStatus, reason: string) {
      return requestJson<Memo>(`/api/admin/memos/${memoId}/status`, { token, body: { status, reason } })
    },
    convertMemoToOpportunity(token: string, memoId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'stage' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) {
      return requestJson<OpportunityRecord>(`/api/admin/memos/${memoId}/convert-to-opportunity`, { token, body: input })
    },
    listPartnerOpportunities(token: string) {
      return requestJson<OpportunityRecord[]>('/api/opportunities', { token })
    },
    listPartnerOpportunityBoardSummaries(token: string) {
      return requestJson<PartnerOpportunityBoardSummary[]>('/api/opportunities/board-summaries', { token })
    },
    getPartnerOpportunity(token: string, opportunityId: number) {
      return requestJson<OpportunityRecord>(`/api/opportunities/${opportunityId}`, { token })
    },
    listOpportunityBoardItems(token: string, opportunityId: number) {
      return requestJson<BoardItemRecord[]>(`/api/opportunities/${opportunityId}/board-items`, { token })
    },
    createOpportunityMemo(token: string, opportunityId: number, input: { body: string; chips?: string[]; title?: string }) {
      return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/memos`, { token, body: input })
    },
    createOpportunitySupportRequest(token: string, opportunityId: number, input: { title: string; body: string; requestType?: SupportRequestType; requestedDueDate?: string }) {
      return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/support-requests`, { token, body: input })
    },
    createOpportunityProgressResult(token: string, opportunityId: number, input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) {
      return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/progress-results`, { token, body: input })
    },
    acknowledgeAdminResponse(token: string, opportunityId: number, boardItemId: number) {
      return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/board-items/${boardItemId}/ack`, { token, body: {} })
    },
    listOpportunities(token: string) {
      return requestJson<OpportunityRecord[]>('/api/admin/opportunities', { token })
    },
    listAdminBoardInbox(token: string) {
      return requestJson<AdminBoardInboxItem[]>('/api/admin/board-inbox', { token })
    },
    createOpportunity(token: string, input: AdminOpportunityCreateInput) {
      return requestJson<OpportunityRecord>('/api/admin/opportunities', { token, body: input })
    },
    updateOpportunity(token: string, opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) {
      return requestJson<OpportunityRecord>(`/api/admin/opportunities/${opportunityId}`, { method: 'PATCH', token, body: input })
    },
    listAdminOpportunityBoardItems(token: string, opportunityId: number) {
      return requestJson<BoardItemRecord[]>(`/api/admin/opportunities/${opportunityId}/board-items`, { token })
    },
    createAdminBoardResponse(token: string, opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) {
      return requestJson<BoardItemRecord>(`/api/admin/opportunities/${opportunityId}/responses`, { token, body: input })
    },
    changeBoardItemStatus(token: string, boardItemId: number, status: SupportRequestStatus, internalNote?: string) {
      return requestJson<BoardItemRecord>(`/api/admin/board-items/${boardItemId}/status`, { method: 'PATCH', token, body: { status, internalNote } })
    },
    listPartners(token: string) {
      return requestJson<AdminPartnerAccount[]>('/api/admin/partners', { token })
    },
    createPartner(token: string, input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'> & Partial<Pick<PartnerAccount, 'status' | 'password'>>) {
      return requestJson<AdminPartnerAccount>('/api/admin/partners', { token, body: input })
    },
    updatePartner(token: string, partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) {
      return requestJson<AdminPartnerAccount>(`/api/admin/partners/${partnerId}`, { method: 'PATCH', token, body: input })
    },
    resetPartnerPassword(token: string, partnerId: number) {
      return requestJson<{ partner: AdminPartnerAccount; temporaryPassword: string }>(`/api/admin/partners/${partnerId}/reset-password`, { token, body: {} })
    },
    convertMemoToZebCase(token: string, memoId: number, input: Partial<ZebCaseCreateInput>) {
      return requestJson<AdminZebCaseView>(`/api/admin/memos/${memoId}/convert-to-zeb`, { token, body: input })
    },
    dispatchEmailOutbox(token: string) {
      return requestJson<{ sent: number; failed: number }>('/api/admin/email-outbox/dispatch', { token, body: {} })
    },
    listEmailOutbox(token: string, limit = 50) {
      return requestJson<EmailOutboxItem[]>(`/api/admin/email-outbox?limit=${limit}`, { token })
    },
    registerFile(token: string, input: { fileName: string; byteSize: number; linkedType: 'memo' | 'zeb_case'; linkedId: number }) {
      return requestJson<ReviewFile>('/api/files/register', { token, body: input })
    },
    uploadFile(token: string, input: FileUploadInput) {
      return requestJson<ReviewFile>('/api/files/upload', { token, body: input })
    },
    deleteReviewFile(token: string, fileId: number) {
      return requestEmpty(`/api/admin/files/${fileId}`, { method: 'DELETE', token })
    },
    setReviewFileScanStatus(token: string, fileId: number, scanStatus: ReviewFile['scanStatus'], reason: string) {
      return requestJson<ReviewFile>(`/api/admin/files/${fileId}/scan`, { method: 'PATCH', token, body: { scanStatus, reason } })
    },
    downloadReviewFile(token: string, fileId: number) {
      return requestBinary(`/api/admin/files/${fileId}/download`, { token })
    },
    createZebCase(token: string, input: ZebCaseCreateInput) {
      return requestJson<PartnerZebResult>('/api/zeb-cases', { token, body: input })
    },
    listAdminZebCases(token: string) {
      return requestJson<AdminZebCaseView[]>('/api/admin/zeb-cases', { token })
    },
    listAuditLogs(token: string, limit = 50) {
      return requestJson<AuditLogItem[]>(`/api/admin/audit-logs?limit=${limit}`, { token })
    },
    getRuntimeDoctor(token: string) {
      return requestJson<RuntimeDoctorReport>('/api/admin/runtime-doctor', { token })
    },
  }
}

function fileNameFromContentDisposition(value: string | null) {
  const utf8Match = value?.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1])
  const fallbackMatch = value?.match(/filename="?([^";]+)"?/i)
  return fallbackMatch?.[1] ?? 'download'
}
