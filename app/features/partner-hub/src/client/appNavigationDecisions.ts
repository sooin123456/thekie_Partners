import type { AdminView, AppMode, PartnerView } from '../types/domain'
import { getAdminViewRefreshTasks, getPartnerViewRefreshTasks, type AdminRefreshTask, type PartnerRefreshTask } from './appViewRefreshPlans'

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
  if (!input.partnerToken) {
    return {
      mode: 'login',
      refreshTasks: [],
      shouldScrollTop: false,
    }
  }

  return {
    mode: 'partner',
    partnerView: input.view,
    refreshTasks: getPartnerViewRefreshTasks(input.view),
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
