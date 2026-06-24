import type { ProductionRuntime, RuntimeSession, SessionRole } from './productionTypes'

type LoginResult = {
  ok: boolean
  reason?: string
  session?: RuntimeSession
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

function createSessionId(role: SessionRole, accountId: number) {
  const randomPart = Math.random().toString(36).slice(2, 12)
  return `${role}-session-${accountId}-${Date.now().toString(36)}-${randomPart}`
}

function upsertRuntimeSession(runtime: ProductionRuntime, session: RuntimeSession) {
  runtime.sessions = runtime.sessions.filter((item) => !(item.role === session.role && item.accountId === session.accountId))
  runtime.sessions.push(session)
}
