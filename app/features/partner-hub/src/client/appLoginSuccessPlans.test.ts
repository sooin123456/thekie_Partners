import { describe, expect, it } from 'vitest'
import { createAdminLoginSuccessPlan, createPartnerLoginSuccessPlan } from './appLoginSuccessPlans'

describe('login success plans', () => {
  it('plans partner login landing on the mobile home surface with partner session data', () => {
    expect(createPartnerLoginSuccessPlan({
      token: 'partner-token',
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })).toEqual({
      role: 'partner',
      mode: 'partner',
      token: 'partner-token',
      displayName: '그린컨설팅',
      partnerView: 'home',
      dataLoad: 'partnerSessionData',
      shouldRefreshPublishedContent: true,
      shouldScrollTop: true,
    })
  })

  it('plans admin login settings data when the requested admin view is settings', () => {
    expect(createAdminLoginSuccessPlan({
      session: {
        token: 'admin-token',
        role: 'admin',
        adminName: '운영 관리자',
      },
      requestedView: 'settings',
    })).toEqual({
      role: 'admin',
      mode: 'admin',
      token: 'admin-token',
      displayName: '운영 관리자',
      dataLoad: 'adminSessionData',
      shouldRefreshPublishedContent: true,
      followUpLoads: ['runtimeDoctor', 'emailOutbox'],
      shouldScrollTop: true,
    })
  })

  it('plans admin ZEB data when the requested admin view is adminZeb', () => {
    expect(createAdminLoginSuccessPlan({
      session: {
        token: 'admin-token',
        role: 'admin',
      },
      requestedView: 'adminZeb',
    })).toMatchObject({
      displayName: 'THEKIE 운영팀',
      followUpLoads: ['adminZebCases'],
    })
  })
})
