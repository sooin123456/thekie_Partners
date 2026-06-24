import { describe, expect, it } from 'vitest'
import { getAdminViewRefreshTasks, getPartnerViewRefreshTasks } from './appViewRefreshPlans'

describe('app view refresh plans', () => {
  it('refreshes partner opportunities when opening the opportunity list', () => {
    expect(getPartnerViewRefreshTasks('opportunities')).toEqual(['partnerOpportunities'])
    expect(getPartnerViewRefreshTasks('home')).toEqual([])
    expect(getPartnerViewRefreshTasks('memo')).toEqual([])
  })

  it('maps admin dashboard and opportunity views to sales pipeline refreshes', () => {
    expect(getAdminViewRefreshTasks('dashboard')).toEqual(['opportunities', 'adminBoardInbox'])
    expect(getAdminViewRefreshTasks('opportunity')).toEqual(['opportunities'])
  })

  it('maps admin operational views to their required refreshes', () => {
    expect(getAdminViewRefreshTasks('adminZeb')).toEqual(['adminZebCases'])
    expect(getAdminViewRefreshTasks('settings')).toEqual(['auditLogs', 'emailOutbox', 'runtimeDoctor'])
    expect(getAdminViewRefreshTasks('partners')).toEqual(['partnerAccounts'])
    expect(getAdminViewRefreshTasks('sharedMemo')).toEqual(['internalMemoNotes'])
    expect(getAdminViewRefreshTasks('content')).toEqual([])
  })
})
