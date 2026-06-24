import type { RuntimeDoctorReport } from '../types/runtimeDoctor'
import { assertAdminApi, json, requireSession } from './httpApiSupport'
import {
  dispatchEmailOutbox,
  listAuditLogsForAdmin,
  listEmailOutboxForAdmin,
  type EmailSender,
  type ProductionRuntime,
} from './productionWorkflow'

type OpsRouteOptions = {
  emailSender?: EmailSender
  runtimeDoctor?: () => RuntimeDoctorReport
}

export async function handleOpsRoute(runtime: ProductionRuntime, request: Request, options: OpsRouteOptions = {}): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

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

  return null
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
