import {
  parsePartnerRequestKindInput,
  parsePartnerStatusInput,
  parsePartnerTypeInput,
} from './httpApiParsers'
import { json, readBody, requireSession } from './httpApiSupport'
import {
  createPartnerForAdmin,
  createPartnerRequestForSession,
  getPartnerProfileForSession,
  listPartnerRequestsForAdmin,
  listPartnersForAdmin,
  resetPartnerPasswordForAdmin,
  updatePartnerForAdmin,
  type ProductionRuntime,
} from './productionWorkflow'

export async function handlePartnerRoute(runtime: ProductionRuntime, request: Request): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

  if (request.method === 'GET' && path === '/api/partner/profile') {
    const session = requireSession(runtime, request)
    return json(getPartnerProfileForSession(runtime, session))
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

  return null
}
