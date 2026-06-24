import { json, readBody, requireSession, sessionResponse } from './httpApiSupport'
import {
  loginAdmin,
  loginApprovedPartner,
  type ProductionRuntime,
} from './productionWorkflow'

export async function handleAuthRoute(runtime: ProductionRuntime, request: Request): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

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

  return null
}
