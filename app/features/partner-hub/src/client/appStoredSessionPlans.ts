import type { AppMode } from '../types/domain'
import type { LoginResponse } from './apiClient'

export type StoredSessionRestorePlan =
  | {
      role: 'admin'
      mode: Extract<AppMode, 'admin'>
      token: string
      displayName: string
      dataLoad: 'adminSessionData'
      shouldRefreshPublishedContent: true
    }
  | {
      role: 'partner'
      mode: Extract<AppMode, 'partner'>
      token: string
      displayName: string
      dataLoad: 'partnerSessionData'
      shouldRefreshPublishedContent: true
    }

export function createStoredSessionRestorePlan(session: LoginResponse): StoredSessionRestorePlan {
  if (session.role === 'admin') {
    return {
      role: 'admin',
      mode: 'admin',
      token: session.token,
      displayName: session.adminName ?? 'THEKIE 운영팀',
      dataLoad: 'adminSessionData',
      shouldRefreshPublishedContent: true,
    }
  }

  return {
    role: 'partner',
    mode: 'partner',
    token: session.token,
    displayName: session.partnerName ?? '승인 파트너',
    dataLoad: 'partnerSessionData',
    shouldRefreshPublishedContent: true,
  }
}
