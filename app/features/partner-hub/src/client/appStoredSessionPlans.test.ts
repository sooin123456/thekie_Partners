import { describe, expect, it } from 'vitest'
import { createStoredSessionRestorePlan } from './appStoredSessionPlans'

describe('stored session restore plans', () => {
  it('plans admin session restoration with admin data and published content loading', () => {
    expect(createStoredSessionRestorePlan({
      token: 'admin-token',
      role: 'admin',
      adminName: '운영 관리자',
    })).toEqual({
      role: 'admin',
      mode: 'admin',
      token: 'admin-token',
      displayName: '운영 관리자',
      dataLoad: 'adminSessionData',
      shouldRefreshPublishedContent: true,
    })
  })

  it('plans partner session restoration with partner data and published content loading', () => {
    expect(createStoredSessionRestorePlan({
      token: 'partner-token',
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })).toEqual({
      role: 'partner',
      mode: 'partner',
      token: 'partner-token',
      displayName: '그린컨설팅',
      dataLoad: 'partnerSessionData',
      shouldRefreshPublishedContent: true,
    })
  })

  it('uses launch-safe display defaults when restored sessions omit names', () => {
    expect(createStoredSessionRestorePlan({
      token: 'partner-token',
      role: 'partner',
    })).toMatchObject({
      displayName: '승인 파트너',
    })

    expect(createStoredSessionRestorePlan({
      token: 'admin-token',
      role: 'admin',
    })).toMatchObject({
      displayName: 'THEKIE 운영팀',
    })
  })
})
