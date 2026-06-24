import type { AdminView, PartnerView } from '../types/domain'

export type PartnerRefreshTask = 'partnerOpportunities'

export type AdminRefreshTask =
  | 'opportunities'
  | 'adminBoardInbox'
  | 'adminZebCases'
  | 'auditLogs'
  | 'emailOutbox'
  | 'runtimeDoctor'
  | 'partnerAccounts'
  | 'internalMemoNotes'

export function getPartnerViewRefreshTasks(view: PartnerView): PartnerRefreshTask[] {
  if (view === 'opportunities') return ['partnerOpportunities']
  return []
}

export function getAdminViewRefreshTasks(view: AdminView): AdminRefreshTask[] {
  if (view === 'dashboard') return ['opportunities', 'adminBoardInbox']
  if (view === 'adminZeb') return ['adminZebCases']
  if (view === 'settings') return ['auditLogs', 'emailOutbox', 'runtimeDoctor']
  if (view === 'opportunity') return ['opportunities']
  if (view === 'partners') return ['partnerAccounts']
  if (view === 'sharedMemo') return ['internalMemoNotes']
  return []
}
