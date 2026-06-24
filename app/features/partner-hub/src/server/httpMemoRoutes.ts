import {
  numberOrUndefined,
  parseBidStatusInput,
  parseCertificationTypeInput,
  parseMemoStatusInput,
  parseMinistryInput,
  parseOpportunityPriority,
  parseProcurementChannelInput,
  stringOrUndefined,
} from './httpApiParsers'
import { assertPartnerApi, findPartnerName, json, readBody, requireSession } from './httpApiSupport'
import {
  addMemoCommentForSession,
  changeSharedMemoStatus,
  convertMemoToOpportunityForAdmin,
  convertMemoToZebCaseForAdmin,
  createInternalMemoNoteForAdmin,
  createMemoForSession,
  listInternalMemoNotesForAdmin,
  shareMemoForReview,
  updateMemoForSession,
  type ProductionRuntime,
} from './productionWorkflow'

export async function handleMemoRoute(runtime: ProductionRuntime, request: Request): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

  if (request.method === 'GET' && path === '/api/memos') {
    const session = requireSession(runtime, request)
    assertPartnerApi(session)
    return json(runtime.memos.filter((memo) => (memo.partnerId ?? 0) === session.partnerId || (memo.partnerId === undefined && memo.partner === findPartnerName(runtime, session.partnerId))))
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

  return null
}
