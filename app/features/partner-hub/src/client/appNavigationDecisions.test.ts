import { describe, expect, it } from 'vitest'
import { createAdminNavigationDecision, createPartnerNavigationDecision } from './appNavigationDecisions'

describe('app navigation decisions', () => {
  it('sends partner navigation to login when no approved partner token exists', () => {
    expect(createPartnerNavigationDecision({ partnerToken: '', view: 'memo' })).toEqual({
      mode: 'login',
      partnerView: undefined,
      refreshTasks: [],
      shouldScrollTop: false,
    })
  })

  it('opens partner views and carries view-specific refresh tasks when token exists', () => {
    expect(createPartnerNavigationDecision({ partnerToken: 'partner-token', view: 'opportunities' })).toEqual({
      mode: 'partner',
      partnerView: 'opportunities',
      refreshTasks: ['partnerOpportunities'],
      shouldScrollTop: true,
    })
  })

  it('normalizes the legacy memo route into the partner board', () => {
    expect(createPartnerNavigationDecision({ partnerToken: 'partner-token', view: 'memo' })).toEqual({
      mode: 'partner',
      partnerView: 'board',
      refreshTasks: [],
      shouldScrollTop: true,
    })
  })

  it('sends admin navigation to admin login while preserving the requested view', () => {
    expect(createAdminNavigationDecision({ adminToken: '', view: 'settings' })).toEqual({
      mode: 'adminLogin',
      adminView: 'settings',
      refreshTasks: [],
      shouldScrollTop: true,
    })
  })

  it('opens admin views and carries view-specific refresh tasks when admin token exists', () => {
    expect(createAdminNavigationDecision({ adminToken: 'admin-token', view: 'dashboard' })).toEqual({
      mode: 'admin',
      adminView: 'dashboard',
      refreshTasks: ['opportunities', 'adminBoardInbox'],
      shouldScrollTop: true,
    })
  })
})
