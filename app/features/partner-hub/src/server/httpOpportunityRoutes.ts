import {
  numberOrUndefined,
  parseBidStatusInput,
  parseBoardItemVisibilityInput,
  parseCertificationTypeInput,
  parseMinistryInput,
  parseOpportunityPriority,
  parseOpportunityStage,
  parseProcurementChannelInput,
  parseProgressResultStatusInput,
  parseStringArray,
  parseSupportRequestStatusInput,
  parseSupportRequestTypeInput,
  stringOrUndefined,
} from './httpApiParsers'
import { json, readBody, requireSession } from './httpApiSupport'
import {
  acknowledgeAdminResponseForSession,
  changeSupportRequestStatusForAdmin,
  createAdminResponseBoardItemForAdmin,
  createOpportunityForAdmin,
  createProgressResultBoardItemForSession,
  createSalesMemoBoardItemForSession,
  createSupportRequestBoardItemForSession,
  getOpportunityForPartner,
  listAdminBoardInboxForAdmin,
  listBoardItemsForOpportunity,
  listOpportunitiesForAdmin,
  listOpportunitiesForPartner,
  listPartnerOpportunityBoardSummariesForSession,
  updateOpportunityForAdmin,
  type ProductionRuntime,
} from './productionWorkflow'

export async function handleOpportunityRoute(runtime: ProductionRuntime, request: Request): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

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

  return null
}
