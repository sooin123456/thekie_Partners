import { describe, expect, it } from 'vitest'
import { getPartnerTabItems, normalizePartnerView, shouldHidePartnerTabs } from './partnerNavigationPresentation'

describe('partner navigation presentation', () => {
  it('renames the legacy memo route into a board tab without changing saved links', () => {
    expect(normalizePartnerView('memo')).toBe('board')
    expect(normalizePartnerView('board')).toBe('board')
    expect(getPartnerTabItems().map((item) => item.label)).toEqual(['홈', '영업건', '게시판', '자료실', '마이'])
  })

  it('keeps focused writing flows away from the bottom tab bar', () => {
    expect(shouldHidePartnerTabs('boardWrite')).toBe(true)
    expect(shouldHidePartnerTabs('customerRegistration')).toBe(true)
    expect(shouldHidePartnerTabs('quoteRequest')).toBe(true)
    expect(shouldHidePartnerTabs('memoAction')).toBe(true)
    expect(shouldHidePartnerTabs('supportAction')).toBe(true)
    expect(shouldHidePartnerTabs('progressAction')).toBe(true)
    expect(shouldHidePartnerTabs('opportunityDetail')).toBe(false)
    expect(shouldHidePartnerTabs('board')).toBe(false)
  })
})
