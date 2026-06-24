import type { MemoStatus } from '../types/domain'
import type { RuntimeDoctorReport } from '../types/runtimeDoctor'
import type { FileBucket } from './fileBucket'
import {
  acknowledgeAdminResponseForSession,
  addMemoCommentForSession,
  changeSharedMemoStatus,
  changeSupportRequestStatusForAdmin,
  convertMemoToOpportunityForAdmin,
  convertMemoToZebCaseForAdmin,
  createAdminResponseBoardItemForAdmin,
  createOpportunityForAdmin,
  createInternalMemoNoteForAdmin,
  createMaterialForAdmin,
  createMemoForSession,
  createNewsForAdmin,
  createPartnerRequestForSession,
  createProgressResultBoardItemForSession,
  createSalesMemoBoardItemForSession,
  createSupportRequestBoardItemForSession,
  createPartnerForAdmin,
  createZebCaseForSession,
  deleteReviewFileForAdmin,
  dispatchEmailOutbox,
  getOpportunityForPartner,
  getPartnerProfileForSession,
  getCleanReviewFileForAdmin,
  listAuditLogsForAdmin,
  listAdminBoardInboxForAdmin,
  listBoardItemsForOpportunity,
  listEmailOutboxForAdmin,
  listInternalMemoNotesForAdmin,
  listOpportunitiesForAdmin,
  listOpportunitiesForPartner,
  listPartnerOpportunityBoardSummariesForSession,
  listPartnerRequestsForAdmin,
  listPublishedMaterials,
  listPublishedNews,
  listAdminZebCases,
  loginAdmin,
  loginApprovedPartner,
  listPartnersForAdmin,
  registerFileForReview,
  resetPartnerPasswordForAdmin,
  setFileScanStatus,
  shareMemoForReview,
  setMaterialPublished,
  setNewsPublished,
  toPartnerZebResult,
  updateMaterialForAdmin,
  updateMemoForSession,
  updateNewsForAdmin,
  updateOpportunityForAdmin,
  updatePartnerForAdmin,
  type ProductionRuntime,
  type RuntimeSession,
  type EmailSender,
  type BoardItemVisibility,
  type ProgressResultStatus,
  type SupportRequestStatus,
  type SupportRequestType,
} from './productionWorkflow'

type ApiBody = Record<string, unknown>

type ApiOptions = {
  fileBucket?: FileBucket
  emailSender?: EmailSender
  runtimeDoctor?: () => RuntimeDoctorReport
}

export async function handleApiRequest(runtime: ProductionRuntime, request: Request, options: ApiOptions = {}): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname

  try {
    if (request.method === 'POST' && path === '/api/auth/login') {
      const body = await readBody(request)
      const result = loginApprovedPartner(runtime, String(body.email ?? ''), String(body.password ?? ''))

      if (!result.ok || !result.session) {
        return json({ error: result.reason }, 401)
      }

      const partner = runtime.partners.find((item) => item.id === result.session?.partnerId)
      return json({
        token: result.session.id,
        role: result.session.role,
        partnerName: partner?.partnerName,
        partnerType: partner?.partnerType,
      })
    }

    if (request.method === 'POST' && path === '/api/admin/auth/login') {
      const body = await readBody(request)
      const result = loginAdmin(runtime, String(body.email ?? ''), String(body.password ?? ''))

      if (!result.ok || !result.session) {
        return json({ error: result.reason }, 401)
      }

      return json({
        token: result.session.id,
        role: result.session.role,
        adminName: runtime.admins.find((admin) => admin.id === result.session?.accountId)?.name,
      })
    }

    if (request.method === 'GET' && path === '/api/auth/session') {
      const session = requireSession(runtime, request)
      return json(sessionResponse(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/memos') {
      const session = requireSession(runtime, request)
      assertPartnerApi(session)
      return json(runtime.memos.filter((memo) => (memo.partnerId ?? 0) === session.partnerId || (memo.partnerId === undefined && memo.partner === findPartnerName(runtime, session.partnerId))))
    }

    if (request.method === 'GET' && path === '/api/materials') {
      return json(listPublishedMaterials(runtime))
    }

    if (request.method === 'GET' && path === '/api/news') {
      return json(listPublishedNews(runtime))
    }

    if (request.method === 'GET' && path === '/api/partner/profile') {
      const session = requireSession(runtime, request)
      return json(getPartnerProfileForSession(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/opportunities') {
      const session = requireSession(runtime, request)
      return json(listOpportunitiesForPartner(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/opportunities/board-summaries') {
      const session = requireSession(runtime, request)
      return json(listPartnerOpportunityBoardSummariesForSession(runtime, session))
    }

    const partnerOpportunityMatch = path.match(/^\/api\/opportunities\/(\d+)$/)
    if (request.method === 'GET' && partnerOpportunityMatch) {
      const session = requireSession(runtime, request)
      return json(getOpportunityForPartner(runtime, session, Number(partnerOpportunityMatch[1])))
    }

    const partnerBoardItemsMatch = path.match(/^\/api\/opportunities\/(\d+)\/board-items$/)
    if (request.method === 'GET' && partnerBoardItemsMatch) {
      const session = requireSession(runtime, request)
      return json(listBoardItemsForOpportunity(runtime, session, Number(partnerBoardItemsMatch[1])))
    }

    const opportunityMemoMatch = path.match(/^\/api\/opportunities\/(\d+)\/memos$/)
    if (request.method === 'POST' && opportunityMemoMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createSalesMemoBoardItemForSession(runtime, session, Number(opportunityMemoMatch[1]), {
        body: String(body.body ?? ''),
        chips: parseStringArray(body.chips),
        title: typeof body.title === 'string' ? body.title : undefined,
      }), 201)
    }

    const opportunitySupportRequestMatch = path.match(/^\/api\/opportunities\/(\d+)\/support-requests$/)
    if (request.method === 'POST' && opportunitySupportRequestMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createSupportRequestBoardItemForSession(runtime, session, Number(opportunitySupportRequestMatch[1]), {
        title: String(body.title ?? ''),
        body: String(body.body ?? ''),
        requestType: parseSupportRequestTypeInput(body.requestType),
        requestedDueDate: typeof body.requestedDueDate === 'string' ? body.requestedDueDate : undefined,
      }), 201)
    }

    const opportunityProgressResultMatch = path.match(/^\/api\/opportunities\/(\d+)\/progress-results$/)
    if (request.method === 'POST' && opportunityProgressResultMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createProgressResultBoardItemForSession(runtime, session, Number(opportunityProgressResultMatch[1]), {
        resultStatus: parseProgressResultStatusInput(body.resultStatus),
        amountKrw: numberOrUndefined(body.amountKrw),
        expectedCloseDate: typeof body.expectedCloseDate === 'string' ? body.expectedCloseDate : undefined,
        winProbability: numberOrUndefined(body.winProbability),
        body: String(body.body ?? ''),
      }), 201)
    }

    const opportunityAckMatch = path.match(/^\/api\/opportunities\/(\d+)\/board-items\/(\d+)\/ack$/)
    if (request.method === 'POST' && opportunityAckMatch) {
      const session = requireSession(runtime, request)
      return json(acknowledgeAdminResponseForSession(
        runtime,
        session,
        Number(opportunityAckMatch[1]),
        Number(opportunityAckMatch[2]),
      ), 201)
    }

    if (request.method === 'POST' && path === '/api/partner/requests') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createPartnerRequestForSession(runtime, session, {
        kind: parsePartnerRequestKindInput(body.kind),
        title: String(body.title ?? ''),
        body: String(body.body ?? ''),
        customerName: typeof body.customerName === 'string' ? body.customerName : undefined,
      }), 201)
    }

    if (request.method === 'POST' && path === '/api/admin/materials') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const material = createMaterialForAdmin(runtime, session, {
        title: String(body.title ?? ''),
        type: parseMaterialTypeInput(body.type) ?? '고객 설명용',
        desc: String(body.desc ?? ''),
        published: body.published === true,
      })
      return json(material, 201)
    }

    if (request.method === 'POST' && path === '/api/admin/news') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const news = createNewsForAdmin(runtime, session, {
        title: String(body.title ?? ''),
        meta: String(body.meta ?? ''),
        category: parseContentCategoryInput(body.category),
        excerpt: typeof body.excerpt === 'string' ? body.excerpt : undefined,
        body: typeof body.body === 'string' ? body.body : undefined,
        pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
        published: body.published === true,
      })
      return json(news, 201)
    }

    const materialPublishMatch = path.match(/^\/api\/admin\/materials\/(\d+)\/publish$/)
    if (request.method === 'PATCH' && materialPublishMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(setMaterialPublished(runtime, session, Number(materialPublishMatch[1]), body.published === true))
    }

    const materialUpdateMatch = path.match(/^\/api\/admin\/materials\/(\d+)$/)
    if (request.method === 'PATCH' && materialUpdateMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(updateMaterialForAdmin(runtime, session, Number(materialUpdateMatch[1]), {
        title: typeof body.title === 'string' ? body.title : undefined,
        type: parseMaterialTypeInput(body.type),
        desc: typeof body.desc === 'string' ? body.desc : undefined,
        published: typeof body.published === 'boolean' ? body.published : undefined,
      }))
    }

    const newsPublishMatch = path.match(/^\/api\/admin\/news\/(\d+)\/publish$/)
    if (request.method === 'PATCH' && newsPublishMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(setNewsPublished(runtime, session, Number(newsPublishMatch[1]), body.published === true))
    }

    const newsUpdateMatch = path.match(/^\/api\/admin\/news\/(\d+)$/)
    if (request.method === 'PATCH' && newsUpdateMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(updateNewsForAdmin(runtime, session, Number(newsUpdateMatch[1]), {
        title: typeof body.title === 'string' ? body.title : undefined,
        meta: typeof body.meta === 'string' ? body.meta : undefined,
        category: parseContentCategoryInput(body.category),
        excerpt: typeof body.excerpt === 'string' ? body.excerpt : undefined,
        body: typeof body.body === 'string' ? body.body : undefined,
        pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
        published: typeof body.published === 'boolean' ? body.published : undefined,
      }))
    }

    if (request.method === 'POST' && path === '/api/memos') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const memo = createMemoForSession(runtime, session, String(body.body ?? ''))
      return json(memo, 201)
    }

    const shareMatch = path.match(/^\/api\/memos\/(\d+)\/share$/)
    if (request.method === 'POST' && shareMatch) {
      const session = requireSession(runtime, request)
      const memo = shareMemoForReview(runtime, session, Number(shareMatch[1]))
      return json(memo)
    }

    const memoUpdateMatch = path.match(/^\/api\/memos\/(\d+)$/)
    if (request.method === 'PATCH' && memoUpdateMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(updateMemoForSession(runtime, session, Number(memoUpdateMatch[1]), String(body.body ?? '')))
    }

    const commentMatch = path.match(/^\/api\/memos\/(\d+)\/comments$/)
    if (request.method === 'POST' && commentMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const memo = addMemoCommentForSession(
        runtime,
        session,
        Number(commentMatch[1]),
        String(body.body ?? ''),
        typeof body.internalNote === 'string' ? body.internalNote : '',
      )
      return json(memo, 201)
    }

    const internalNoteMatch = path.match(/^\/api\/admin\/memos\/(\d+)\/internal-notes$/)
    if (internalNoteMatch && request.method === 'GET') {
      const session = requireSession(runtime, request)
      return json(listInternalMemoNotesForAdmin(runtime, session, Number(internalNoteMatch[1])))
    }

    if (internalNoteMatch && request.method === 'POST') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createInternalMemoNoteForAdmin(runtime, session, Number(internalNoteMatch[1]), String(body.body ?? '')), 201)
    }

    const adminStatusMatch = path.match(/^\/api\/admin\/memos\/(\d+)\/status$/)
    if (request.method === 'POST' && adminStatusMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const memo = changeSharedMemoStatus(
        runtime,
        session,
        Number(adminStatusMatch[1]),
        parseMemoStatusInput(body.status),
        String(body.reason ?? ''),
      )
      return json(memo)
    }

    const convertOpportunityMatch = path.match(/^\/api\/admin\/memos\/(\d+)\/convert-to-opportunity$/)
    if (request.method === 'POST' && convertOpportunityMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const result = convertMemoToOpportunityForAdmin(runtime, session, Number(convertOpportunityMatch[1]), {
        priority: parseOpportunityPriority(body.priority),
        internalNote: String(body.internalNote ?? ''),
        localGovernment: stringOrUndefined(body.localGovernment),
        ownerDepartment: stringOrUndefined(body.ownerDepartment),
        contactPerson: stringOrUndefined(body.contactPerson),
        certificationType: parseCertificationTypeInput(body.certificationType),
        budgetRange: stringOrUndefined(body.budgetRange),
        procurementChannel: parseProcurementChannelInput(body.procurementChannel),
        ministry: parseMinistryInput(body.ministry),
        bidStatus: parseBidStatusInput(body.bidStatus),
        registeredAt: stringOrUndefined(body.registeredAt),
        projectStartDate: stringOrUndefined(body.projectStartDate),
        projectEndDate: stringOrUndefined(body.projectEndDate),
        expectedCloseDate: stringOrUndefined(body.expectedCloseDate),
        dealAmountKrw: numberOrUndefined(body.dealAmountKrw),
        winProbability: numberOrUndefined(body.winProbability),
      })
      return json(result.opportunity, result.created ? 201 : 200)
    }

    const convertZebMatch = path.match(/^\/api\/admin\/memos\/(\d+)\/convert-to-zeb$/)
    if (request.method === 'POST' && convertZebMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const result = convertMemoToZebCaseForAdmin(runtime, session, Number(convertZebMatch[1]), {
        address: typeof body.address === 'string' ? body.address : undefined,
        buildingUse: typeof body.buildingUse === 'string' ? body.buildingUse : undefined,
        areaM2: numberOrUndefined(body.areaM2),
        floors: typeof body.floors === 'string' ? body.floors : undefined,
        buildingType: typeof body.buildingType === 'string' ? body.buildingType : undefined,
        primaryDemandKwhM2Year: numberOrUndefined(body.primaryDemandKwhM2Year),
        primaryProductionKwhM2Year: numberOrUndefined(body.primaryProductionKwhM2Year),
        hasEnergyManagementSystem: body.hasEnergyManagementSystem === true,
      })
      return json(result.zebCase, result.created ? 201 : 200)
    }

    if (request.method === 'GET' && path === '/api/admin/opportunities') {
      const session = requireSession(runtime, request)
      return json(listOpportunitiesForAdmin(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/admin/board-inbox') {
      const session = requireSession(runtime, request)
      return json(listAdminBoardInboxForAdmin(runtime, session))
    }

    if (request.method === 'POST' && path === '/api/admin/opportunities') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createOpportunityForAdmin(runtime, session, {
        partnerId: Number(body.partnerId ?? 0),
        title: String(body.title ?? ''),
        sourceBody: stringOrUndefined(body.sourceBody),
        priority: parseOpportunityPriority(body.priority),
        internalNote: String(body.internalNote ?? ''),
        localGovernment: stringOrUndefined(body.localGovernment),
        ownerDepartment: stringOrUndefined(body.ownerDepartment),
        contactPerson: stringOrUndefined(body.contactPerson),
        certificationType: parseCertificationTypeInput(body.certificationType),
        budgetRange: stringOrUndefined(body.budgetRange),
        procurementChannel: parseProcurementChannelInput(body.procurementChannel),
        ministry: parseMinistryInput(body.ministry),
        bidStatus: parseBidStatusInput(body.bidStatus),
        registeredAt: stringOrUndefined(body.registeredAt),
        projectStartDate: stringOrUndefined(body.projectStartDate),
        projectEndDate: stringOrUndefined(body.projectEndDate),
        expectedCloseDate: stringOrUndefined(body.expectedCloseDate),
        dealAmountKrw: numberOrUndefined(body.dealAmountKrw),
        winProbability: numberOrUndefined(body.winProbability),
      }), 201)
    }

    const adminBoardItemsMatch = path.match(/^\/api\/admin\/opportunities\/(\d+)\/board-items$/)
    if (request.method === 'GET' && adminBoardItemsMatch) {
      const session = requireSession(runtime, request)
      return json(listBoardItemsForOpportunity(runtime, session, Number(adminBoardItemsMatch[1])))
    }

    const adminBoardResponseMatch = path.match(/^\/api\/admin\/opportunities\/(\d+)\/responses$/)
    if (request.method === 'POST' && adminBoardResponseMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createAdminResponseBoardItemForAdmin(runtime, session, Number(adminBoardResponseMatch[1]), {
        parentBoardItemId: numberOrUndefined(body.parentBoardItemId),
        body: String(body.body ?? ''),
        visibility: parseBoardItemVisibilityInput(body.visibility),
      }), 201)
    }

    const adminBoardStatusMatch = path.match(/^\/api\/admin\/board-items\/(\d+)\/status$/)
    if (request.method === 'PATCH' && adminBoardStatusMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(changeSupportRequestStatusForAdmin(
        runtime,
        session,
        Number(adminBoardStatusMatch[1]),
        parseSupportRequestStatusInput(body.status),
        typeof body.internalNote === 'string' ? body.internalNote : undefined,
      ))
    }

    const opportunityUpdateMatch = path.match(/^\/api\/admin\/opportunities\/(\d+)$/)
    if (request.method === 'PATCH' && opportunityUpdateMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(updateOpportunityForAdmin(runtime, session, Number(opportunityUpdateMatch[1]), {
        stage: parseOpportunityStage(body.stage),
        priority: parseOpportunityPriority(body.priority),
        internalNote: typeof body.internalNote === 'string' ? body.internalNote : undefined,
        localGovernment: stringOrUndefined(body.localGovernment),
        ownerDepartment: stringOrUndefined(body.ownerDepartment),
        contactPerson: stringOrUndefined(body.contactPerson),
        certificationType: parseCertificationTypeInput(body.certificationType),
        budgetRange: stringOrUndefined(body.budgetRange),
        procurementChannel: parseProcurementChannelInput(body.procurementChannel),
        ministry: parseMinistryInput(body.ministry),
        bidStatus: parseBidStatusInput(body.bidStatus),
        registeredAt: stringOrUndefined(body.registeredAt),
        projectStartDate: stringOrUndefined(body.projectStartDate),
        projectEndDate: stringOrUndefined(body.projectEndDate),
        expectedCloseDate: stringOrUndefined(body.expectedCloseDate),
        dealAmountKrw: numberOrUndefined(body.dealAmountKrw),
        winProbability: numberOrUndefined(body.winProbability),
      }))
    }

    if (request.method === 'GET' && path === '/api/admin/partners') {
      const session = requireSession(runtime, request)
      return json(listPartnersForAdmin(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/admin/partner-requests') {
      const session = requireSession(runtime, request)
      return json(listPartnerRequestsForAdmin(runtime, session))
    }

    if (request.method === 'POST' && path === '/api/admin/partners') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(createPartnerForAdmin(runtime, session, {
        partnerName: String(body.partnerName ?? ''),
        email: String(body.email ?? ''),
        partnerType: parsePartnerTypeInput(body.partnerType) ?? '영업 파트너',
        status: parsePartnerStatusInput(body.status),
        password: typeof body.password === 'string' ? body.password : undefined,
      }), 201)
    }

    const partnerUpdateMatch = path.match(/^\/api\/admin\/partners\/(\d+)$/)
    if (request.method === 'PATCH' && partnerUpdateMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(updatePartnerForAdmin(runtime, session, Number(partnerUpdateMatch[1]), {
        partnerType: parsePartnerTypeInput(body.partnerType),
        status: parsePartnerStatusInput(body.status),
      }))
    }

    const partnerPasswordResetMatch = path.match(/^\/api\/admin\/partners\/(\d+)\/reset-password$/)
    if (request.method === 'POST' && partnerPasswordResetMatch) {
      const session = requireSession(runtime, request)
      return json(resetPartnerPasswordForAdmin(runtime, session, Number(partnerPasswordResetMatch[1])))
    }

    if (request.method === 'POST' && path === '/api/files/register') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const file = registerFileForReview(runtime, session, {
        fileName: String(body.fileName ?? ''),
        byteSize: Number(body.byteSize ?? 0),
        linkedType: body.linkedType === 'memo' ? 'memo' : 'zeb_case',
        linkedId: Number(body.linkedId ?? 0),
      })
      return json(file, 201)
    }

    if (request.method === 'POST' && path === '/api/files/upload') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      if (!options.fileBucket) throw new Error('파일 저장소가 설정되지 않았습니다.')
      const content = decodeBase64(String(body.contentBase64 ?? ''))
      const stored = await options.fileBucket.put({
        fileName: String(body.fileName ?? ''),
        content,
      })
      const file = registerFileForReview(runtime, session, {
        fileName: String(body.fileName ?? ''),
        byteSize: Number(body.byteSize ?? content.byteLength),
        linkedType: body.linkedType === 'memo' ? 'memo' : 'zeb_case',
        linkedId: Number(body.linkedId ?? 0),
        storageKey: stored.storageKey,
        sha256: stored.sha256,
      })
      return json(file, 201)
    }

    if (request.method === 'POST' && path === '/api/zeb-cases') {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      const zebCase = createZebCaseForSession(runtime, session, {
        address: String(body.address ?? ''),
        buildingUse: String(body.buildingUse ?? ''),
        areaM2: Number(body.areaM2 ?? 0),
        floors: String(body.floors ?? ''),
        buildingType: String(body.buildingType ?? ''),
        primaryDemandKwhM2Year: numberOrUndefined(body.primaryDemandKwhM2Year),
        primaryProductionKwhM2Year: numberOrUndefined(body.primaryProductionKwhM2Year),
        hasEnergyManagementSystem: body.hasEnergyManagementSystem === true,
      })
      return json(toPartnerZebResult(zebCase), 201)
    }

    const scanMatch = path.match(/^\/api\/admin\/files\/(\d+)\/scan$/)
    if (request.method === 'PATCH' && scanMatch) {
      const session = requireSession(runtime, request)
      const body = await readBody(request)
      return json(setFileScanStatus(
        runtime,
        session,
        Number(scanMatch[1]),
        body.scanStatus === 'blocked' ? 'blocked' : body.scanStatus === 'clean' ? 'clean' : 'queued',
        String(body.reason ?? ''),
      ))
    }

    const downloadMatch = path.match(/^\/api\/admin\/files\/(\d+)\/download$/)
    if (request.method === 'GET' && downloadMatch) {
      const session = requireSession(runtime, request)
      if (!options.fileBucket?.get) throw new Error('파일 저장소가 설정되지 않았습니다.')
      const file = getCleanReviewFileForAdmin(runtime, session, Number(downloadMatch[1]))
      const content = await options.fileBucket.get(file.storageKey)
      return binary(content, file.fileName, contentTypeForExtension(file.extension))
    }

    const deleteFileMatch = path.match(/^\/api\/admin\/files\/(\d+)$/)
    if (request.method === 'DELETE' && deleteFileMatch) {
      const session = requireSession(runtime, request)
      const file = deleteReviewFileForAdmin(runtime, session, Number(deleteFileMatch[1]))
      await options.fileBucket?.delete?.(file.storageKey)
      return new Response(null, { status: 204 })
    }

    if (request.method === 'GET' && path === '/api/admin/zeb-cases') {
      const session = requireSession(runtime, request)
      return json(listAdminZebCases(runtime, session))
    }

    if (request.method === 'GET' && path === '/api/admin/audit-logs') {
      const session = requireSession(runtime, request)
      return json(listAuditLogsForAdmin(runtime, session, Number(url.searchParams.get('limit') ?? 50)))
    }

    if (request.method === 'GET' && path === '/api/admin/runtime-doctor') {
      const session = requireSession(runtime, request)
      assertAdminApi(session)
      return json(options.runtimeDoctor?.() ?? createRehearsalDoctorReport())
    }

    if (request.method === 'GET' && path === '/api/admin/email-outbox') {
      const session = requireSession(runtime, request)
      return json(listEmailOutboxForAdmin(runtime, session, Number(url.searchParams.get('limit') ?? 50)))
    }

    if (request.method === 'POST' && path === '/api/admin/email-outbox/dispatch') {
      const session = requireSession(runtime, request)
      assertAdminApi(session)
      if (!options.emailSender) throw new Error('이메일 발송자가 설정되지 않았습니다.')
      return json(await dispatchEmailOutbox(runtime, options.emailSender))
    }

    return json({ error: 'API 경로를 찾을 수 없습니다.' }, 404)
  } catch (error) {
    const message = error instanceof Error ? error.message : '처리 중 오류가 발생했습니다.'
    const status = errorStatus(message)
    return json({ error: message }, status)
  }
}

async function readBody(request: Request): Promise<ApiBody> {
  if (!request.headers.get('content-type')?.includes('application/json')) return {}
  return request.json() as Promise<ApiBody>
}

function requireSession(runtime: ProductionRuntime, request: Request): RuntimeSession {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const session = runtime.sessions.find((item) => item.id === token)
  if (!session) {
    throw new Error('유효하지 않은 세션입니다.')
  }

  if (session.role === 'admin') {
    const admin = runtime.admins.find((item) => item.id === session.accountId && item.status === 'active')
    if (!admin) throw new Error('유효하지 않은 세션입니다.')
    return session
  }

  const partner = runtime.partners.find((item) => item.id === session.partnerId && item.status === 'approved')
  if (!partner) throw new Error('유효하지 않은 세션입니다.')
  return session
}

function sessionResponse(runtime: ProductionRuntime, session: RuntimeSession) {
  if (session.role === 'admin') {
    return {
      token: session.id,
      role: session.role,
      adminName: runtime.admins.find((admin) => admin.id === session.accountId)?.name,
    }
  }

  const partner = runtime.partners.find((item) => item.id === session.partnerId)
  return {
    token: session.id,
    role: session.role,
    partnerName: partner?.partnerName,
    partnerType: partner?.partnerType,
  }
}

function assertPartnerApi(session: RuntimeSession): asserts session is RuntimeSession & { role: 'partner'; partnerId: number } {
  if (session.role !== 'partner' || !session.partnerId) {
    throw new Error('파트너 세션이 필요합니다.')
  }
}

function assertAdminApi(session: RuntimeSession): asserts session is RuntimeSession & { role: 'admin' } {
  if (session.role !== 'admin') {
    throw new Error('관리자 세션이 필요합니다.')
  }
}

function findPartnerName(runtime: ProductionRuntime, partnerId: number) {
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner.partnerName
}

function numberOrUndefined(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : undefined
}

function parseStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined
}

function parseOpportunityPriority(value: unknown) {
  if (value === '낮음' || value === '보통' || value === '높음') return value
  return '보통'
}

function parseOpportunityStage(value: unknown) {
  if (value === '상담 예정' || value === '견적 준비' || value === '제안 진행' || value === '계약' || value === '실패' || value === '보류') return value
  return undefined
}

function parsePartnerTypeInput(value: unknown) {
  if (value === '전략적 파트너' || value === '영업 파트너' || value === '우수 파트너') return value
  return undefined
}

function parseMaterialTypeInput(value: unknown) {
  if (value === '고객 설명용' || value === '파트너 필요용' || value === '공지' || value === '정책 트렌드' || value === '제도 사례') return value
  return undefined
}

function parsePartnerStatusInput(value: unknown) {
  if (value === 'approved' || value === 'pending' || value === 'blocked') return value
  return undefined
}

function parseContentCategoryInput(value: unknown) {
  if (value === '공지' || value === '정책 트렌드' || value === '제도 사례' || value === '자료' || value === '사례' || value === '가이드') return value
  return undefined
}

function parsePartnerRequestKindInput(value: unknown) {
  if (value === '고객 소개' || value === 'ZEB 검토' || value === '자료 요청' || value === '기술 문의' || value === '지원 요청') return value
  return '고객 소개'
}

function parseMemoStatusInput(value: unknown): MemoStatus {
  if (value === '내 메모' || value === '접수됨' || value === '검토중' || value === '추가정보 요청' || value === '제안 준비' || value === '완료' || value === '보류') return value
  return '검토중'
}

function parseSupportRequestTypeInput(value: unknown): SupportRequestType | undefined {
  if (value === '자료 요청' || value === '기술 검토' || value === '견적 방향' || value === '제안서 방향' || value === '동행 미팅' || value === '기타') return value
  return undefined
}

function parseProgressResultStatusInput(value: unknown): ProgressResultStatus {
  if (value === '상담중' || value === '견적제출' || value === '수주' || value === '실패' || value === '보류') return value
  return '상담중'
}

function parseBoardItemVisibilityInput(value: unknown): BoardItemVisibility {
  if (value === 'partner_visible' || value === 'admin_internal') return value
  return 'partner_visible'
}

function parseSupportRequestStatusInput(value: unknown): SupportRequestStatus {
  if (value === '접수' || value === '답변중' || value === '답변완료' || value === '보류') return value
  return '접수'
}

function parseCertificationTypeInput(value: unknown) {
  if (value === '예비인증' || value === '본인증' || value === '해당없음') return value
  return undefined
}

function parseProcurementChannelInput(value: unknown) {
  if (value === '조달청' || value === '수의/직접' || value === '민간' || value === '기타') return value
  return undefined
}

function parseMinistryInput(value: unknown) {
  if (value === '국방부' || value === '국토부' || value === '산업부' || value === '환경부' || value === '지자체' || value === '기타') return value
  return undefined
}

function errorStatus(message: string) {
  if (message.includes('관리자 세션') || message.includes('파트너 세션')) return 403
  if (message.includes('로그인') || message.includes('세션')) return 401
  if (message.includes('본인') || message.includes('배정된') || message.includes('관리자')) return 403
  return 400
}

function parseBidStatusInput(value: unknown) {
  if (value === '입찰 전' || value === '입찰 후' || value === '수의 검토' || value === '미정') return value
  return undefined
}

function stringOrUndefined(value: unknown) {
  return typeof value === 'string' ? value : undefined
}

function createRehearsalDoctorReport(): RuntimeDoctorReport {
  return {
    ok: true,
    mode: 'rehearsal',
    checks: [
      {
        name: 'Rehearsal runtime configuration',
        ok: true,
        detail: 'Local file-backed rehearsal runtime is ready.',
      },
    ],
  }
}

function decodeBase64(value: string) {
  if (!value) throw new Error('파일 본문이 필요합니다.')
  const binary = globalThis.atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function binary(content: Uint8Array, fileName: string, contentType: string) {
  const body = content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength) as ArrayBuffer
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': contentType,
      'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  })
}

function contentTypeForExtension(extension: string) {
  if (extension === 'pdf') return 'application/pdf'
  if (extension === 'png') return 'image/png'
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg'
  if (extension === 'xlsx' || extension === 'xls') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  if (extension === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return 'application/octet-stream'
}
