import type { AppMode } from '../types/domain'
import type { StoredSession } from './sessionStore'

export type AppSessionBootstrap = {
  mode: AppMode
  partnerToken: string
  adminToken: string
  partnerName: string
  adminName: string
}

export function createAppSessionBootstrap(session: StoredSession | null): AppSessionBootstrap {
  return {
    mode: session?.role === 'admin' ? 'admin' : session ? 'partner' : 'login',
    partnerToken: session?.role === 'partner' ? session.token : '',
    adminToken: session?.role === 'admin' ? session.token : '',
    partnerName: session?.role === 'partner' ? session.partnerName ?? '승인 파트너' : '승인 파트너',
    adminName: session?.role === 'admin' ? session.adminName ?? 'THEKIE 운영팀' : 'THEKIE 운영팀',
  }
}
