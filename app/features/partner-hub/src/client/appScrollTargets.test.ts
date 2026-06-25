import { describe, expect, it } from 'vitest'
import { getPartnerScrollContainerSelector } from './appScrollTargets'

describe('app scroll targets', () => {
  it('uses the partner app inner main container for partner route changes', () => {
    expect(getPartnerScrollContainerSelector()).toBe('.partner-app-frame .phone-main')
  })
})
