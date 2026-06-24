import { describe, expect, it } from 'vitest'
import { createAppSessionBootstrap } from './appSessionBootstrap'

describe('createAppSessionBootstrap', () => {
  it('starts at partner app mode from a stored partner session', () => {
    expect(createAppSessionBootstrap({
      token: 'partner-token',
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })).toEqual({
      mode: 'partner',
      partnerToken: 'partner-token',
      adminToken: '',
      partnerName: '그린컨설팅',
      adminName: 'THEKIE 운영팀',
    })
  })

  it('starts at admin app mode from a stored admin session', () => {
    expect(createAppSessionBootstrap({
      token: 'admin-token',
      role: 'admin',
      adminName: '운영 관리자',
    })).toEqual({
      mode: 'admin',
      partnerToken: '',
      adminToken: 'admin-token',
      partnerName: '승인 파트너',
      adminName: '운영 관리자',
    })
  })

  it('uses login defaults when no stored session exists', () => {
    expect(createAppSessionBootstrap(null)).toEqual({
      mode: 'login',
      partnerToken: '',
      adminToken: '',
      partnerName: '승인 파트너',
      adminName: 'THEKIE 운영팀',
    })
  })
})
