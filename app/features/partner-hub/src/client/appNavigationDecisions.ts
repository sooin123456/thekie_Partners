import type { AdminView, AppMode, PartnerView } from '../types/domain'
import { getAdminViewRefreshTasks, getPartnerViewRefreshTasks, type AdminRefreshTask, type PartnerRefreshTask } from './appViewRefreshPlans'
import { normalizePartnerView } from './partnerNavigationPresentation'

export type PartnerNavigationDecision = {
  mode: Extract<AppMode, 'login' | 'partner'>
  partnerView?: PartnerView
  refreshTasks: PartnerRefreshTask[]
  shouldScrollTop: boolean
}

export type AdminNavigationDecision = {
  mode: Extract<AppMode, 'adminLogin' | 'admin'>
  adminView: AdminView
  refreshTasks: AdminRefreshTask[]
  shouldScrollTop: boolean
}

export function createPartnerNavigationDecision(input: { partnerToken: string; view: PartnerView }): PartnerNavigationDecision {
  const partnerView = normalizePartnerView(input.view)
  if (!input.partnerToken) {
    return {
      mode: 'login',
      refreshTasks: [],
      shouldScrollTop: false,
    }
  }

  return {
    mode: 'partner',
    partnerView,
    refreshTasks: getPartnerViewRefreshTasks(partnerView),
    shouldScrollTop: true,
  }
}

export function createAdminNavigationDecision(input: { adminToken: string; view: AdminView }): AdminNavigationDecision {
  if (!input.adminToken) {
    return {
      mode: 'adminLogin',
      adminView: input.view,
      refreshTasks: [],
      shouldScrollTop: true,
    }
  }

  return {
    mode: 'admin',
    adminView: input.view,
    refreshTasks: getAdminViewRefreshTasks(input.view),
    shouldScrollTop: true,
  }
}
