import type { AdminView, AppMode, PartnerView } from '../types/domain'
import type { LoginResponse } from './apiClient'

export type LoginFollowUpLoad = 'runtimeDoctor' | 'emailOutbox' | 'adminZebCases'

export type PartnerLoginSuccessPlan = {
  role: 'partner'
  mode: Extract<AppMode, 'partner'>
  token: string
  displayName: string
  partnerView: Extract<PartnerView, 'home'>
  dataLoad: 'partnerSessionData'
  shouldRefreshPublishedContent: true
  shouldScrollTop: true
}

export type AdminLoginSuccessPlan = {
  role: 'admin'
  mode: Extract<AppMode, 'admin'>
  token: string
  displayName: string
  dataLoad: 'adminSessionData'
  shouldRefreshPublishedContent: true
  followUpLoads: LoginFollowUpLoad[]
  shouldScrollTop: true
}

export function createPartnerLoginSuccessPlan(session: LoginResponse): PartnerLoginSuccessPlan {
  return {
    role: 'partner',
    mode: 'partner',
    token: session.token,
    displayName: session.partnerName ?? '승인 파트너',
    partnerView: 'home',
    dataLoad: 'partnerSessionData',
    shouldRefreshPublishedContent: true,
    shouldScrollTop: true,
  }
}

export function createAdminLoginSuccessPlan(input: { session: LoginResponse; requestedView: AdminView }): AdminLoginSuccessPlan {
  return {
    role: 'admin',
    mode: 'admin',
    token: input.session.token,
    displayName: input.session.adminName ?? 'THEKIE 운영팀',
    dataLoad: 'adminSessionData',
    shouldRefreshPublishedContent: true,
    followUpLoads: getAdminLoginFollowUpLoads(input.requestedView),
    shouldScrollTop: true,
  }
}

function getAdminLoginFollowUpLoads(view: AdminView): LoginFollowUpLoad[] {
  if (view === 'settings') return ['runtimeDoctor', 'emailOutbox']
  if (view === 'adminZeb') return ['adminZebCases']
  return []
}
