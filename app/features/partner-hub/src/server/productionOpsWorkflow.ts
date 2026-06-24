import { assertAdmin } from './productionAccess'
import type {
  AuditLogItem,
  EmailOutboxItem,
  ProductionRuntime,
  RuntimeSession,
} from './productionTypes'

export function listEmailOutboxForAdmin(runtime: ProductionRuntime, session: RuntimeSession, limit = 50): EmailOutboxItem[] {
  assertAdmin(session)
  const safeLimit = Math.max(1, Math.min(limit, 100))
  return [...runtime.emailOutbox].reverse().slice(0, safeLimit)
}

export function listAuditLogsForAdmin(runtime: ProductionRuntime, session: RuntimeSession, limit = 50): AuditLogItem[] {
  assertAdmin(session)
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100)
  return runtime.auditLogs.slice(-safeLimit).reverse()
}
